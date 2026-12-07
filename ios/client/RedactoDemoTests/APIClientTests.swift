import XCTest

@testable import RedactoDemo

/// The backend's error contract (`{ error }`, 401 means signed out), the requests the app
/// sends, and the session rules in `AppModel`, against a stubbed URLSession. No server or
/// simulator network needed.
final class APIClientTests: XCTestCase {
    override func tearDown() {
        StubURLProtocol.reset()
        super.tearDown()
    }

    // MARK: - Error parsing

    func testA401MeansTheSessionIsGone() {
        let body = Data(#"{"error":"Not signed in. Log in again."}"#.utf8)

        XCTAssertEqual(APIError.from(status: 401, body: body), .sessionExpired(message: "Not signed in. Log in again."))
    }

    func testOtherStatusesKeepTheServersMessage() {
        let body = Data(#"{"error":"A valid email is required."}"#.utf8)

        XCTAssertEqual(APIError.from(status: 400, body: body), .server(status: 400, message: "A valid email is required."))
    }

    func testABodyThatIsNotJSONFallsBackToTheStatusText() {
        let error = APIError.from(status: 503, body: Data("<html>Bad gateway</html>".utf8))

        XCTAssertEqual(error, .server(status: 503, message: HTTPURLResponse.localizedString(forStatusCode: 503)))
    }

    func testProblemNamesTheBackendURLWhenItIsUnreachable() {
        let problem = Problem(APIError.unreachable(url: "http://localhost:3000", reason: "Could not connect to the server."))

        XCTAssertEqual(problem.title, "Can't reach the backend")
        XCTAssertTrue(problem.message.contains("http://localhost:3000"))
        XCTAssertEqual(problem.detail, "Could not connect to the server.")
    }

    // MARK: - Requests

    func testLoginPostsEmailAndNameWithoutASession() async throws {
        StubURLProtocol.respond(status: 200, json: Self.loginJSON)

        let login = try await makeClient().login(email: "ada@example.com", name: "Ada")

        XCTAssertEqual(login, LoginResponse(sessionToken: "session-1", user: Self.ada))
        let request = try XCTUnwrap(StubURLProtocol.lastRequest)
        XCTAssertEqual(request.httpMethod, "POST")
        XCTAssertEqual(request.url?.absoluteString, "http://demo.test:3000/api/auth/login")
        XCTAssertNil(request.value(forHTTPHeaderField: "Authorization"))
        let body = try XCTUnwrap(StubURLProtocol.lastBody)
        XCTAssertEqual(try JSONDecoder().decode([String: String].self, from: body), ["email": "ada@example.com", "name": "Ada"])
    }

    func testMeSendsTheSessionAsBearer() async throws {
        StubURLProtocol.respond(status: 200, json: #"{"user":{"id":"u_1","email":"ada@example.com","name":"Ada"}}"#)

        let user = try await makeClient().me(sessionToken: "session-1")

        XCTAssertEqual(user, Self.ada)
        let request = try XCTUnwrap(StubURLProtocol.lastRequest)
        XCTAssertEqual(request.httpMethod, "GET")
        XCTAssertEqual(request.url?.absoluteString, "http://demo.test:3000/api/me")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Authorization"), "Bearer session-1")
    }

    func testMeThrowsSessionExpiredOnA401() async {
        StubURLProtocol.respond(status: 401, json: #"{"error":"Not signed in. Log in again."}"#)

        do {
            _ = try await makeClient().me(sessionToken: "session-1")
            XCTFail("Expected an error")
        } catch let error as APIError {
            XCTAssertEqual(error, .sessionExpired(message: "Not signed in. Log in again."))
        } catch {
            XCTFail("Unexpected error \(error)")
        }
    }

    func testLogoutAcceptsAnEmpty204() async throws {
        StubURLProtocol.respond(status: 204, json: "")

        try await makeClient().logout(sessionToken: "session-1")
    }

    // MARK: - Session

    @MainActor
    func testSignUpKeepsTheSessionStraightAway() async {
        StubURLProtocol.respond(status: 200, json: Self.loginJSON)
        let model = AppModel(api: makeClient())

        await model.signUp(name: "Ada", email: "ada@example.com")

        XCTAssertTrue(model.isSignedIn)
        XCTAssertEqual(model.user, Self.ada)
        XCTAssertNil(model.problem)
        XCTAssertFalse(model.isSigningIn)
    }

    @MainActor
    func testAFailedSignUpStaysSignedOutAndSaysWhy() async {
        StubURLProtocol.respond(status: 400, json: #"{"error":"A valid email is required."}"#)
        let model = AppModel(api: makeClient())

        await model.signUp(name: "Ada", email: "not-an-email")

        XCTAssertFalse(model.isSignedIn)
        XCTAssertEqual(model.problem, Problem(title: "Backend error (400)", message: "A valid email is required."))
    }

    @MainActor
    func testA401WhileSignedInClearsTheSession() async {
        StubURLProtocol.respond(status: 200, json: Self.loginJSON)
        let model = AppModel(api: makeClient())
        await model.signUp(name: "Ada", email: "ada@example.com")

        StubURLProtocol.respond(status: 401, json: #"{"error":"Not signed in. Log in again."}"#)
        await model.reloadUser()

        XCTAssertFalse(model.isSignedIn)
        XCTAssertEqual(model.problem?.title, "Signed out")
    }

    @MainActor
    func testOtherErrorsWhileSignedInKeepTheSession() async {
        StubURLProtocol.respond(status: 200, json: Self.loginJSON)
        let model = AppModel(api: makeClient())
        await model.signUp(name: "Ada", email: "ada@example.com")

        StubURLProtocol.respond(status: 500, json: #"{"error":"Internal error."}"#)
        await model.reloadUser()

        XCTAssertTrue(model.isSignedIn)
        XCTAssertEqual(model.problem?.title, "Backend error (500)")
    }

    @MainActor
    func testLogOutForgetsTheSession() async {
        StubURLProtocol.respond(status: 200, json: Self.loginJSON)
        let model = AppModel(api: makeClient())
        await model.signUp(name: "Ada", email: "ada@example.com")

        StubURLProtocol.respond(status: 204, json: "")
        let backendCall = model.logOut()

        XCTAssertFalse(model.isSignedIn)
        XCTAssertNil(model.user)
        XCTAssertNil(model.problem)

        // Wait for the backend call, so it can't land in the next test's stub.
        await backendCall?.value
        let request = try? XCTUnwrap(StubURLProtocol.lastRequest)
        XCTAssertEqual(request?.httpMethod, "POST")
        XCTAssertEqual(request?.url?.absoluteString, "http://demo.test:3000/api/auth/logout")
        XCTAssertEqual(request?.value(forHTTPHeaderField: "Authorization"), "Bearer session-1")
    }

    // MARK: - Config

    func testBackendURLPrefersTheEnvironmentThenInfoPlist() {
        let info: [String: Any] = ["BackendURL": "http://my-mac.local:3000"]

        XCTAssertEqual(
            AppConfig.backendURL(environment: ["BACKEND_URL": "http://10.0.0.5:3000"], info: info).absoluteString,
            "http://10.0.0.5:3000"
        )
        XCTAssertEqual(AppConfig.backendURL(environment: [:], info: info).absoluteString, "http://my-mac.local:3000")
        XCTAssertEqual(
            AppConfig.backendURL(environment: ["BACKEND_URL": "  "], info: ["BackendURL": "$(BACKEND_URL)"]),
            AppConfig.defaultBackendURL
        )
    }

    // MARK: - Helpers

    private static let ada = DemoUser(id: "u_1", email: "ada@example.com", name: "Ada")
    private static let loginJSON = #"{"session_token":"session-1","user":{"id":"u_1","email":"ada@example.com","name":"Ada"}}"#

    private func makeClient() -> APIClient {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [StubURLProtocol.self]
        let baseURL = URL(string: "http://demo.test:3000") ?? AppConfig.defaultBackendURL
        return APIClient(baseURL: baseURL, session: URLSession(configuration: configuration))
    }
}

/// Answers every request with one canned response and remembers the request.
final class StubURLProtocol: URLProtocol, @unchecked Sendable {
    private static let lock = NSLock()
    nonisolated(unsafe) private static var status = 200
    nonisolated(unsafe) private static var payload = Data()
    nonisolated(unsafe) private(set) static var lastRequest: URLRequest?
    nonisolated(unsafe) private(set) static var lastBody: Data?

    static func respond(status: Int, json: String) {
        lock.withLock {
            Self.status = status
            Self.payload = Data(json.utf8)
        }
    }

    static func reset() {
        lock.withLock {
            status = 200
            payload = Data()
            lastRequest = nil
            lastBody = nil
        }
    }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        let (status, payload) = Self.lock.withLock { () -> (Int, Data) in
            Self.lastRequest = request
            // URLSession moves the body into a stream before a protocol sees it.
            Self.lastBody = request.httpBody ?? request.httpBodyStream.map(Self.read)
            return (Self.status, Self.payload)
        }
        guard let url = request.url,
              let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "application/json"])
        else {
            client?.urlProtocol(self, didFailWithError: URLError(.badURL))
            return
        }
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: payload)
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}

    private static func read(_ stream: InputStream) -> Data {
        stream.open()
        defer { stream.close() }
        var data = Data()
        var buffer = [UInt8](repeating: 0, count: 1024)
        while stream.hasBytesAvailable {
            let count = stream.read(&buffer, maxLength: buffer.count)
            guard count > 0 else { break }
            data.append(buffer, count: count)
        }
        return data
    }
}

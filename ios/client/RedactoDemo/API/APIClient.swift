import Foundation

/// What went wrong talking to the demo backend, in the terms the screens act on.
enum APIError: LocalizedError, Equatable {
    /// 401: the session token is unknown or gone (the server keeps sessions in memory,
    /// so a restart ends them). The app sends the user back to sign up.
    case sessionExpired(message: String)
    /// Any other non-2xx answer from the backend.
    case server(status: Int, message: String)
    /// The backend could not be reached at all.
    case unreachable(url: String, reason: String)
    /// A 2xx answer we could not read.
    case unexpectedResponse

    var errorDescription: String? {
        switch self {
        case .sessionExpired(let message):
            return message
        case .server(let status, let message):
            return "The backend answered \(status): \(message)"
        case .unreachable(let url, let reason):
            return "Could not reach the backend at \(url). Is the server running? (\(reason))"
        case .unexpectedResponse:
            return "The backend sent a response the app could not read."
        }
    }

    /// Maps a non-2xx response to an error. Kept apart from the network code so it can
    /// be tested on its own.
    static func from(status: Int, body: Data) -> APIError {
        let parsed = try? JSONDecoder().decode(ErrorBody.self, from: body)
        let message = parsed?.error ?? HTTPURLResponse.localizedString(forStatusCode: status)

        if status == 401 {
            return .sessionExpired(message: message)
        }
        return .server(status: status, message: message)
    }
}

/// The app's only way to its own backend. Signed-in calls send the session token as
/// `Authorization: Bearer <token>`.
struct APIClient: Sendable {
    let baseURL: URL
    var session: URLSession = .shared

    /// Demo login: no password. A real app verifies the email first.
    func login(email: String, name: String) async throws -> LoginResponse {
        try await send("POST", "api/auth/login", body: ["email": email, "name": name])
    }

    /// Who the session belongs to. Throws `APIError.sessionExpired` if the backend no
    /// longer knows the session.
    func me(sessionToken: String) async throws -> DemoUser {
        let response: MeResponse = try await send("GET", "api/me", sessionToken: sessionToken)
        return response.user
    }

    func logout(sessionToken: String) async throws {
        let _: EmptyResponse = try await send("POST", "api/auth/logout", sessionToken: sessionToken)
    }

    // MARK: - Transport

    private struct EmptyResponse: Decodable {}

    private func send<Response: Decodable>(
        _ method: String,
        _ path: String,
        sessionToken: String? = nil,
        body: [String: String]? = nil
    ) async throws -> Response {
        var request = URLRequest(url: baseURL.appendingPathComponent(path))
        request.httpMethod = method
        request.timeoutInterval = 20
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let sessionToken {
            request.setValue("Bearer \(sessionToken)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(body)
        }

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let error as URLError {
            throw APIError.unreachable(url: baseURL.absoluteString, reason: error.localizedDescription)
        }

        guard let http = response as? HTTPURLResponse else {
            throw APIError.unexpectedResponse
        }
        guard (200..<300).contains(http.statusCode) else {
            throw APIError.from(status: http.statusCode, body: data)
        }
        // 204 (logout) has no body to decode.
        if http.statusCode == 204, let empty = EmptyResponse() as? Response {
            return empty
        }
        do {
            return try JSONDecoder().decode(Response.self, from: data)
        } catch {
            throw APIError.unexpectedResponse
        }
    }
}

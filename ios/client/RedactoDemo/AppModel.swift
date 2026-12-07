import Foundation

/// The app's session in one place: sign up, check the session, log out. The views only
/// draw this state and call these methods.
///
/// Everything is kept in memory, so relaunching the app starts signed out. A real app
/// keeps its session token in the Keychain.
@MainActor
final class AppModel: ObservableObject {
    /// The signed-in user. The dashboard shows while this is set.
    @Published private(set) var user: DemoUser?
    @Published private(set) var isSigningIn = false
    @Published var problem: Problem?

    let api: APIClient
    private var sessionToken: String?

    var isSignedIn: Bool { user != nil }

    init(api: APIClient = APIClient(baseURL: AppConfig.backendURL)) {
        self.api = api
    }

    // MARK: - Sign up

    /// `POST /api/auth/login`. The session is kept as soon as the backend answers, and
    /// the dashboard opens.
    func signUp(name: String, email: String) async {
        problem = nil
        isSigningIn = true
        defer { isSigningIn = false }
        do {
            let login = try await api.login(email: email, name: name)
            sessionToken = login.sessionToken
            user = login.user
        } catch {
            problem = Problem(error)
        }
    }

    // MARK: - Signed in

    /// `GET /api/me`. The dashboard calls it when it opens and on pull to refresh, so a
    /// session the backend has forgotten (it keeps sessions in memory) is noticed at once.
    func reloadUser() async {
        guard let token = sessionToken else { return }
        do {
            let current = try await api.me(sessionToken: token)
            // The user may have logged out while the request was in flight.
            guard sessionToken == token else { return }
            user = current
            problem = nil
        } catch {
            guard sessionToken == token else { return }
            handleSignedInFailure(error)
        }
    }

    // MARK: - Log out

    /// Forgets the session at once, then tells the backend. Returns the backend call so a
    /// caller (a test) can wait for it; the UI doesn't need to.
    @discardableResult
    func logOut() -> Task<Void, Never>? {
        let token = sessionToken
        clearSession()
        problem = nil
        guard let token else { return nil }
        let api = api
        return Task {
            // Best effort: the app has already forgotten the session, whatever the server says.
            try? await api.logout(sessionToken: token)
        }
    }

    /// A 401 means the backend no longer knows the session: drop it, and the root view
    /// sends the user to sign up with the reason. Anything else leaves the user signed in.
    private func handleSignedInFailure(_ error: Error) {
        if case APIError.sessionExpired = error {
            clearSession()
        }
        problem = Problem(error)
    }

    private func clearSession() {
        sessionToken = nil
        user = nil
    }
}

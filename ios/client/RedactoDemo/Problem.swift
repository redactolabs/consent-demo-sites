import Foundation

/// An error as the screens show it: a title, a sentence on what to do, and the
/// technical reason underneath when there is one.
struct Problem: Equatable {
    let title: String
    let message: String
    let detail: String?

    init(title: String, message: String, detail: String? = nil) {
        self.title = title
        self.message = message
        self.detail = detail
    }

    init(_ error: Error) {
        switch error as? APIError {
        case .sessionExpired?:
            self.init(
                title: "Signed out",
                message: "The backend no longer knows this session (it keeps sessions in memory, so a restart ends them). Sign up again."
            )
        case .server(let status, let message)?:
            self.init(title: "Backend error (\(status))", message: message)
        case .unreachable(let url, let reason)?:
            self.init(
                title: "Can't reach the backend",
                message: "Could not reach the backend at \(url). Start the server (see the README) or change BACKEND_URL.",
                detail: reason
            )
        case .unexpectedResponse?:
            self.init(title: "Unexpected response", message: error.localizedDescription)
        case nil:
            self.init(title: "Something went wrong", message: error.localizedDescription)
        }
    }
}

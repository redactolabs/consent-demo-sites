import Foundation

// The demo backend's JSON, as `server/src/app.ts` sends it.

struct DemoUser: Decodable, Equatable, Sendable {
    let id: String
    let email: String
    let name: String
}

/// `POST /api/auth/login`.
struct LoginResponse: Decodable, Equatable, Sendable {
    let sessionToken: String
    let user: DemoUser

    enum CodingKeys: String, CodingKey {
        case sessionToken = "session_token"
        case user
    }
}

/// `GET /api/me`.
struct MeResponse: Decodable, Equatable, Sendable {
    let user: DemoUser
}

/// Every error the backend sends: `{ error }`.
struct ErrorBody: Decodable, Equatable, Sendable {
    let error: String
}

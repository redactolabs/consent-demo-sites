import Foundation

/// The app's only setting: where its own backend is.
///
/// First match wins:
/// 1. `BACKEND_URL` environment variable (Xcode: Edit Scheme > Run > Arguments). Only
///    applies when Xcode launches the app.
/// 2. `BackendURL` in Info.plist, set from the `BACKEND_URL` build setting in project.yml.
/// 3. `http://localhost:3000`, which the Simulator reaches on the Mac.
enum AppConfig {
    static let environmentKey = "BACKEND_URL"
    static let infoPlistKey = "BackendURL"

    static let defaultBackendURL: URL = {
        guard let url = URL(string: "http://localhost:3000") else {
            preconditionFailure("The default backend URL is not a URL.")
        }
        return url
    }()

    static let backendURL: URL = backendURL(
        environment: ProcessInfo.processInfo.environment,
        info: Bundle.main.infoDictionary
    )

    static func backendURL(environment: [String: String], info: [String: Any]?) -> URL {
        httpURL(environment[environmentKey])
            ?? httpURL(info?[infoPlistKey] as? String)
            ?? defaultBackendURL
    }

    /// An absolute http(s) URL, or nil for anything else (blank, an unexpanded
    /// `$(BACKEND_URL)`, a typo), so a bad value falls through to the next source.
    private static func httpURL(_ value: String?) -> URL? {
        guard let trimmed = value?.trimmingCharacters(in: .whitespacesAndNewlines),
              let url = URL(string: trimmed),
              let scheme = url.scheme?.lowercased(),
              scheme == "http" || scheme == "https",
              url.host != nil
        else { return nil }
        return url
    }
}

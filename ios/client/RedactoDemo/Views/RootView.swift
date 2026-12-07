import SwiftUI

/// Home and Sign up while signed out, the dashboard while signed in.
struct RootView: View {
    @EnvironmentObject private var model: AppModel
    @State private var path: [Screen] = []

    enum Screen: Hashable {
        case signUp
    }

    var body: some View {
        Group {
            if model.isSignedIn {
                DashboardView()
            } else {
                NavigationStack(path: $path) {
                    HomeView(onSignUp: { path = [.signUp] })
                        .navigationDestination(for: Screen.self) { _ in
                            SignUpView()
                        }
                }
            }
        }
        .onChange(of: model.isSignedIn) { isSignedIn in
            if isSignedIn {
                // Logging out later starts again at Home.
                path = []
            } else if model.problem != nil {
                // The session ended under the dashboard: say why on the sign-up screen.
                path = [.signUp]
            }
        }
    }
}

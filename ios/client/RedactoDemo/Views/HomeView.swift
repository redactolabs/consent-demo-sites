import SwiftUI

/// The landing page.
struct HomeView: View {
    let onSignUp: () -> Void

    private let features: [(icon: String, title: String, text: String)] = [
        ("person.badge.plus", "Sign up", "A demo login: any name and email works, with no password."),
        ("rectangle.grid.2x2", "Dashboard", "Your account, as the backend sees it."),
        ("rectangle.portrait.and.arrow.right", "Log out", "Ends your session on the backend too."),
    ]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                hero
                VStack(spacing: 0) {
                    ForEach(features, id: \.title) { feature in
                        HStack(alignment: .top, spacing: 14) {
                            Image(systemName: feature.icon)
                                .font(.title3)
                                .foregroundStyle(Color.brand)
                                .frame(width: 32)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(feature.title).font(.headline).foregroundStyle(Color.ink)
                                Text(feature.text).font(.subheadline).foregroundStyle(Color.muted)
                            }
                            Spacer(minLength: 0)
                        }
                        .padding(16)
                    }
                }
                .background(.white, in: RoundedRectangle(cornerRadius: 16))
                .padding(16)
                .padding(.bottom, 16)
            }
        }
        .background(Color.canvas)
        .ignoresSafeArea(edges: .top)
        .toolbar(.hidden, for: .navigationBar)
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Demo App", systemImage: "app.badge")
                .font(.title3.bold())
                .padding(.bottom, 24)
            Text("Sign up, see your\naccount, log out.")
                .font(.system(size: 38, weight: .heavy))
            Text("This sample app stands in for a Redacto customer's product.")
                .font(.body)
                .opacity(0.75)
            Button(action: onSignUp) {
                Label("Sign up", systemImage: "arrow.right")
                    .labelStyle(.titleAndIcon)
                    .font(.headline)
                    .foregroundStyle(Color.brandDark)
                    .padding(.horizontal, 28)
                    .padding(.vertical, 14)
                    .background(Color.accent, in: RoundedRectangle(cornerRadius: 14))
            }
            .padding(.top, 8)
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(24)
        .padding(.top, 72)
        .padding(.bottom, 16)
        .background(
            LinearGradient(colors: [.brand, .brandDark], startPoint: .topLeading, endPoint: .bottomTrailing)
        )
    }
}

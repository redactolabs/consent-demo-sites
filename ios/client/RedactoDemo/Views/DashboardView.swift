import SwiftUI

/// The signed-in app: who you are, and Log out. It checks the session with the backend
/// when it opens and on pull to refresh.
struct DashboardView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                header

                VStack(alignment: .leading, spacing: 8) {
                    Text("DASHBOARD")
                        .font(.caption.weight(.semibold))
                        .opacity(0.6)
                    Text("Welcome to the Demo App")
                        .font(.title.bold())
                    Text("You're signed in. Your account details are below.")
                        .font(.footnote)
                        .opacity(0.6)
                }
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(24)
                .background(
                    LinearGradient(colors: [.brand, .brandDark], startPoint: .topLeading, endPoint: .bottomTrailing),
                    in: RoundedRectangle(cornerRadius: 20)
                )

                if let user = model.user {
                    accountCard(user)
                }

                if let problem = model.problem {
                    ProblemCard(problem: problem)
                }
            }
            .padding(20)
        }
        .background(Color.canvas)
        .refreshable { await model.reloadUser() }
        .task { await model.reloadUser() }
    }

    private var header: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Hi, \(model.user?.name ?? "there")")
                    .font(.title2.bold())
                    .foregroundStyle(Color.ink)
                Text(model.user?.email ?? "")
                    .font(.subheadline)
                    .foregroundStyle(Color.muted)
                    .lineLimit(1)
            }
            Spacer()
            Button("Log out") { model.logOut() }
            .buttonStyle(.bordered)
        }
    }

    private func accountCard(_ user: DemoUser) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("Your account", systemImage: "person.crop.circle")
                .font(.headline)
                .foregroundStyle(Color.brand)
            AccountRow(label: "Name", value: user.name)
            Divider()
            AccountRow(label: "Email", value: user.email)
            Divider()
            AccountRow(label: "User ID", value: user.id, monospaced: true)
        }
        .padding(20)
        .background(.white, in: RoundedRectangle(cornerRadius: 16))
    }
}

private struct AccountRow: View {
    let label: String
    let value: String
    var monospaced = false

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label)
                .font(.caption)
                .foregroundStyle(Color.muted)
            Text(value)
                .font(monospaced ? .subheadline.monospaced() : .subheadline)
                .foregroundStyle(Color.ink)
                .textSelection(.enabled)
        }
        .accessibilityElement(children: .combine)
    }
}

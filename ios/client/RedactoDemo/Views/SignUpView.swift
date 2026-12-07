import SwiftUI

/// Name and email, then `AppModel.signUp`: the backend signs you in and the dashboard opens.
struct SignUpView: View {
    @EnvironmentObject private var model: AppModel
    @State private var name = ""
    @State private var email = ""
    @FocusState private var focused: Field?

    private enum Field { case name, email }

    private var trimmedEmail: String { email.trimmingCharacters(in: .whitespaces) }
    private var trimmedName: String { name.trimmingCharacters(in: .whitespaces) }
    private var emailLooksValid: Bool {
        trimmedEmail.range(of: #"^[^\s@]+@[^\s@]+\.[^\s@]+$"#, options: .regularExpression) != nil
    }
    private var isBusy: Bool { model.isSigningIn }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("Create your account")
                        .font(.largeTitle.bold())
                        .foregroundStyle(Color.ink)
                    Text("Demo sign-up: no password.")
                        .foregroundStyle(Color.muted)
                }

                VStack(spacing: 0) {
                    TextField("Name", text: $name)
                        .textContentType(.name)
                        .submitLabel(.next)
                        .focused($focused, equals: .name)
                        .onSubmit { focused = .email }
                        .padding(16)
                    Divider().padding(.leading, 16)
                    TextField("you@example.com", text: $email)
                        .textContentType(.emailAddress)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .submitLabel(.go)
                        .focused($focused, equals: .email)
                        .onSubmit(submit)
                        .padding(16)
                }
                .background(.white, in: RoundedRectangle(cornerRadius: 16))
                .disabled(isBusy)

                if !email.isEmpty && !emailLooksValid {
                    Text("Enter an email like you@example.com.")
                        .font(.footnote)
                        .foregroundStyle(Color.danger)
                }

                Button(action: submit) {
                    if isBusy {
                        HStack(spacing: 10) {
                            ProgressView().tint(.white)
                            Text("Signing in…")
                        }
                    } else {
                        Text("Continue")
                    }
                }
                .buttonStyle(PrimaryButtonStyle())
                .disabled(isBusy || !emailLooksValid)

                if let problem = model.problem {
                    ProblemCard(problem: problem)
                }

                Text("Backend: \(model.api.baseURL.absoluteString)")
                    .font(.footnote)
                    .foregroundStyle(Color.muted)
            }
            .padding(20)
        }
        .background(Color.canvas)
        .navigationTitle("Sign up")
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear { model.problem = nil }
    }

    private func submit() {
        guard emailLooksValid, !isBusy else { return }
        focused = nil
        Task { await model.signUp(name: trimmedName, email: trimmedEmail) }
    }
}

import SwiftUI

/// The app's colours.
extension Color {
    static let brand = Color(rgb: 0x0F4C3A)
    static let brandDark = Color(rgb: 0x082B20)
    static let accent = Color(rgb: 0x34D399)
    static let canvas = Color(rgb: 0xF5F5F0)
    static let ink = Color(rgb: 0x111827)
    static let muted = Color(rgb: 0x6B7280)
    static let danger = Color(rgb: 0xB91C1C)
    static let dangerSurface = Color(rgb: 0xFEF2F2)

    init(rgb: UInt32) {
        self.init(
            .sRGB,
            red: Double((rgb >> 16) & 0xFF) / 255,
            green: Double((rgb >> 8) & 0xFF) / 255,
            blue: Double(rgb & 0xFF) / 255
        )
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity, minHeight: 52)
            .background(Color.brand, in: RoundedRectangle(cornerRadius: 14))
            .opacity(isEnabled ? (configuration.isPressed ? 0.85 : 1) : 0.6)
    }
}

/// A failed step, with the technical reason under it when there is one.
struct ProblemCard: View {
    let problem: Problem

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Label(problem.title, systemImage: "exclamationmark.triangle.fill")
                .font(.subheadline.weight(.semibold))
            Text(problem.message)
                .font(.subheadline)
            if let detail = problem.detail {
                Text(detail)
                    .font(.footnote.monospaced())
                    .textSelection(.enabled)
            }
        }
        .foregroundStyle(Color.danger)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Color.dangerSurface, in: RoundedRectangle(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }
}

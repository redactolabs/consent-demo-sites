import 'api/models.dart';

/// The signed-in user, held in memory only: closing the app signs out. A real
/// app keeps the session token in secure storage (Keychain / Keystore).
class DemoSession {
  const DemoSession({required this.sessionToken, required this.user});

  /// The backend's own session, sent as `Authorization: Bearer`.
  final String sessionToken;
  final DemoUser user;
}

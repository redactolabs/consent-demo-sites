// The shapes the demo backend answers with. Each `fromJson` checks the fields it
// needs and throws a FormatException otherwise, so a wrong server shows up as one
// clear error instead of a null deep inside a widget.

class DemoUser {
  const DemoUser({required this.id, required this.email, required this.name});

  factory DemoUser.fromJson(Object? json) {
    if (json case {'id': final String id, 'email': final String email, 'name': final String name}) {
      return DemoUser(id: id, email: email, name: name);
    }
    throw const FormatException('The user object is missing a field.');
  }

  final String id;
  final String email;
  final String name;
}

/// `POST /api/auth/login`.
class LoginResult {
  const LoginResult({required this.sessionToken, required this.user});

  factory LoginResult.fromJson(Map<String, Object?> json) {
    if (json case {'session_token': final String sessionToken}) {
      return LoginResult(sessionToken: sessionToken, user: DemoUser.fromJson(json['user']));
    }
    throw const FormatException('POST /api/auth/login has no session_token.');
  }

  final String sessionToken;
  final DemoUser user;
}

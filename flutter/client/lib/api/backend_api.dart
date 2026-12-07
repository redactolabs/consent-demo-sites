import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'models.dart';

/// The app's client for its own backend (`../server`).
class BackendApi {
  BackendApi({
    required this.baseUrl,
    http.Client? client,
    this.timeout = const Duration(seconds: 15),
  }) : _client = client ?? http.Client();

  final Uri baseUrl;
  final Duration timeout;
  final http.Client _client;

  /// Demo login: no password. A real app verifies the email first.
  Future<LoginResult> login({required String email, required String name}) async {
    final json = await _send('POST', '/api/auth/login', body: {'email': email, 'name': name});
    return _parse(() => LoginResult.fromJson(json));
  }

  /// Who the session belongs to. Throws a 401 [BackendException] once the
  /// backend has forgotten the session.
  Future<DemoUser> fetchMe(String sessionToken) async {
    final json = await _send('GET', '/api/me', sessionToken: sessionToken);
    return _parse(() => DemoUser.fromJson(json['user']));
  }

  Future<void> logout(String sessionToken) async {
    await _send('POST', '/api/auth/logout', sessionToken: sessionToken);
  }

  Future<Map<String, Object?>> _send(
    String method,
    String path, {
    String? sessionToken,
    Map<String, Object?>? body,
  }) async {
    final url = baseUrl.replace(path: '${baseUrl.path}$path');
    final request = http.Request(method, url)..headers['Accept'] = 'application/json';
    if (sessionToken != null) request.headers['Authorization'] = 'Bearer $sessionToken';
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }

    final http.Response response;
    try {
      response = await http.Response.fromStream(await _client.send(request).timeout(timeout));
    } on TimeoutException {
      throw BackendException.unreachable(url, 'no answer in ${timeout.inSeconds} s');
    } on http.ClientException catch (error) {
      throw BackendException.unreachable(url, error.message);
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw BackendException.fromResponse(response);
    }
    if (response.statusCode == 204 || response.bodyBytes.isEmpty) return const {};
    final decoded = _decodeJson(response);
    if (decoded is Map<String, Object?>) return decoded;
    throw BackendException(response.statusCode, '$method $path did not answer with a JSON object.');
  }

  T _parse<T>(T Function() parse) {
    try {
      return parse();
    } on FormatException catch (error) {
      throw BackendException(200, error.message);
    }
  }
}

/// A failed backend call. [statusCode] is 0 when the backend was not reached.
class BackendException implements Exception {
  const BackendException(this.statusCode, this.message);

  /// Reads the server's error shape: `{ error }`.
  factory BackendException.fromResponse(http.Response response) {
    final message = switch (_decodeJson(response)) {
      {'error': final String error} when error.isNotEmpty => error,
      _ => 'The backend answered ${response.statusCode}.',
    };
    return BackendException(response.statusCode, message);
  }

  factory BackendException.unreachable(Uri url, String reason) => BackendException(
    0,
    'Could not reach the backend at ${url.origin} ($reason). Is the server running, '
    'and is BACKEND_URL right for this device?',
  );

  final int statusCode;
  final String message;

  /// The backend no longer knows this session: send the user back to sign in.
  bool get isSessionExpired => statusCode == 401;

  @override
  String toString() => 'BackendException($statusCode): $message';
}

Object? _decodeJson(http.Response response) {
  try {
    return jsonDecode(utf8.decode(response.bodyBytes));
  } on FormatException {
    return null;
  }
}

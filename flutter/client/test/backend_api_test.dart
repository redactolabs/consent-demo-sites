import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:redacto_flutter_demo/api/backend_api.dart';
import 'package:redacto_flutter_demo/config.dart';

final _backend = Uri.parse('http://backend.test');

http.Response _json(int status, Object body) =>
    http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json'});

BackendApi _api(MockClientHandler handler) =>
    BackendApi(baseUrl: _backend, client: MockClient(handler));

const _user = {'id': 'u1', 'email': 'you@example.com', 'name': 'You'};

void main() {
  group('errors', () {
    test('a 400 carries the server\'s message', () async {
      final api = _api((_) async => _json(400, {'error': 'A valid email is required.'}));

      await expectLater(
        api.login(email: 'nope', name: ''),
        throwsA(
          isA<BackendException>()
              .having((e) => e.statusCode, 'statusCode', 400)
              .having((e) => e.message, 'message', 'A valid email is required.')
              .having((e) => e.isSessionExpired, 'isSessionExpired', isFalse),
        ),
      );
    });

    test('a 401 means the session is gone', () async {
      final api = _api((_) async => _json(401, {'error': 'Not signed in. Log in again.'}));

      await expectLater(
        api.fetchMe('stale'),
        throwsA(
          isA<BackendException>()
              .having((e) => e.isSessionExpired, 'isSessionExpired', isTrue)
              .having((e) => e.message, 'message', 'Not signed in. Log in again.'),
        ),
      );
    });

    test('a body that is not JSON still gives a readable error', () async {
      final api = _api((_) async => http.Response('<html>Service unavailable</html>', 503));

      await expectLater(
        api.fetchMe('session-1'),
        throwsA(
          isA<BackendException>()
              .having((e) => e.statusCode, 'statusCode', 503)
              .having((e) => e.message, 'message', 'The backend answered 503.'),
        ),
      );
    });

    test('an unreachable backend says where it looked', () async {
      final api = _api((_) async => throw http.ClientException('Connection refused'));

      await expectLater(
        api.login(email: 'you@example.com', name: 'You'),
        throwsA(
          isA<BackendException>()
              .having((e) => e.statusCode, 'statusCode', 0)
              .having((e) => e.message, 'message', contains('http://backend.test')),
        ),
      );
    });

    test('a 200 with the wrong shape is an error, not a crash', () async {
      final api = _api((_) async => _json(200, {'session_token': 'session-1'}));

      await expectLater(
        api.login(email: 'you@example.com', name: 'You'),
        throwsA(isA<BackendException>()),
      );
    });
  });

  group('requests', () {
    test('login sends email and name', () async {
      late http.Request sent;
      final api = _api((request) async {
        sent = request;
        return _json(200, {'session_token': 'session-1', 'user': _user});
      });

      final login = await api.login(email: 'you@example.com', name: 'You');

      expect(sent.method, 'POST');
      expect(sent.url.toString(), 'http://backend.test/api/auth/login');
      expect(sent.headers['Authorization'], isNull);
      expect(jsonDecode(sent.body), {'email': 'you@example.com', 'name': 'You'});
      expect(login.sessionToken, 'session-1');
      expect(login.user.id, 'u1');
      expect(login.user.email, 'you@example.com');
    });

    test('me sends the session', () async {
      late http.Request sent;
      final api = _api((request) async {
        sent = request;
        return _json(200, {'user': _user});
      });

      final user = await api.fetchMe('session-1');

      expect(sent.method, 'GET');
      expect(sent.url.path, '/api/me');
      expect(sent.headers['Authorization'], 'Bearer session-1');
      expect(user.name, 'You');
    });

    test('logout sends the session and accepts an empty 204', () async {
      late http.Request sent;
      final api = _api((request) async {
        sent = request;
        return http.Response('', 204);
      });

      await api.logout('session-1');

      expect(sent.method, 'POST');
      expect(sent.url.path, '/api/auth/logout');
      expect(sent.headers['Authorization'], 'Bearer session-1');
    });
  });

  test('backend URL: the define wins, then a per-platform default', () {
    expect(
      AppConfig.backendUrlFor('http://192.168.1.20:3000/', TargetPlatform.iOS).toString(),
      'http://192.168.1.20:3000',
    );
    expect(AppConfig.backendUrlFor('', TargetPlatform.android).toString(), 'http://10.0.2.2:3000');
    expect(AppConfig.backendUrlFor('', TargetPlatform.iOS).toString(), 'http://localhost:3000');
  });
}

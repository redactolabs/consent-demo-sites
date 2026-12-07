import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:redacto_flutter_demo/api/backend_api.dart';
import 'package:redacto_flutter_demo/api/models.dart';
import 'package:redacto_flutter_demo/screens/dashboard_screen.dart';
import 'package:redacto_flutter_demo/session.dart';
import 'package:redacto_flutter_demo/theme.dart';

http.Response _json(int status, Object body) =>
    http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json'});

const _user = DemoUser(id: 'demo-user-1', email: 'you@example.com', name: 'You');
const _userJson = {'id': 'demo-user-1', 'email': 'you@example.com', 'name': 'You'};

Widget _app(MockClientHandler handler) => MaterialApp(
  theme: appTheme(),
  home: DashboardScreen(
    api: BackendApi(baseUrl: Uri.parse('http://backend.test'), client: MockClient(handler)),
    session: const DemoSession(sessionToken: 'session-1', user: _user),
  ),
);

void main() {
  testWidgets('a forgotten session goes back to sign up with a note', (tester) async {
    await tester.pumpWidget(
      _app((_) async => _json(401, {'error': 'Not signed in. Log in again.'})),
    );
    await tester.pumpAndSettle();

    expect(find.text('Create your account'), findsOneWidget);
    expect(find.text('Your session ended. Sign up again to continue.'), findsOneWidget);
  });

  testWidgets('an unreachable backend shows the error and can retry', (tester) async {
    var reachable = false;
    await tester.pumpWidget(
      _app((_) async {
        if (!reachable) throw http.ClientException('Connection refused');
        return _json(200, {'user': _userJson});
      }),
    );
    await tester.pumpAndSettle();

    expect(find.text('Backend not reachable'), findsOneWidget);

    reachable = true;
    await tester.tap(find.widgetWithText(FilledButton, 'Try again'));
    await tester.pumpAndSettle();

    expect(find.text('Welcome, You'), findsOneWidget);
    expect(find.text('demo-user-1'), findsOneWidget);
  });

  testWidgets('log out ends the backend session and goes home', (tester) async {
    final requests = <http.Request>[];
    await tester.pumpWidget(
      _app((request) async {
        requests.add(request);
        return switch (request.url.path) {
          '/api/me' => _json(200, {'user': _userJson}),
          _ => http.Response('', 204),
        };
      }),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Log out'));
    await tester.pumpAndSettle();

    expect(requests.map((r) => r.url.path), ['/api/me', '/api/auth/logout']);
    expect(requests[1].headers['Authorization'], 'Bearer session-1');
    expect(find.widgetWithText(FilledButton, 'Sign up'), findsOneWidget);
  });
}

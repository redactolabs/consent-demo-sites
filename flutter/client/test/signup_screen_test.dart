import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:redacto_flutter_demo/api/backend_api.dart';
import 'package:redacto_flutter_demo/screens/signup_screen.dart';
import 'package:redacto_flutter_demo/theme.dart';

http.Response _json(int status, Object body) =>
    http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json'});

Widget _app(MockClientHandler handler) => MaterialApp(
  theme: appTheme(),
  home: SignUpScreen(
    api: BackendApi(baseUrl: Uri.parse('http://backend.test'), client: MockClient(handler)),
  ),
);

Future<void> _fillAndSubmit(
  WidgetTester tester, {
  String name = 'You',
  required String email,
}) async {
  await tester.enterText(find.widgetWithText(TextFormField, 'Name'), name);
  await tester.enterText(find.widgetWithText(TextFormField, 'Email'), email);
  await tester.tap(find.widgetWithText(FilledButton, 'Continue'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('an empty form asks for both fields and calls nothing', (tester) async {
    var calls = 0;
    await tester.pumpWidget(
      _app((_) async {
        calls++;
        return _json(500, {});
      }),
    );

    await tester.tap(find.widgetWithText(FilledButton, 'Continue'));
    await tester.pumpAndSettle();

    expect(find.text('Enter your name'), findsOneWidget);
    expect(find.text('Enter your email'), findsOneWidget);
    expect(calls, 0);
  });

  testWidgets('a malformed email is refused before any request', (tester) async {
    var calls = 0;
    await tester.pumpWidget(
      _app((_) async {
        calls++;
        return _json(500, {});
      }),
    );

    await _fillAndSubmit(tester, email: 'not-an-email');

    expect(find.text('Enter your name'), findsNothing);
    expect(find.text('Enter a valid email address'), findsOneWidget);
    expect(calls, 0);
  });

  testWidgets('signing up opens the dashboard with the account', (tester) async {
    final requests = <http.Request>[];
    const user = {'id': 'demo-user-1', 'email': 'you@example.com', 'name': 'You'};
    await tester.pumpWidget(
      _app((request) async {
        requests.add(request);
        return switch (request.url.path) {
          '/api/auth/login' => _json(200, {'session_token': 'session-1', 'user': user}),
          '/api/me' => _json(200, {'user': user}),
          _ => _json(404, {'error': 'Not found.'}),
        };
      }),
    );

    await _fillAndSubmit(tester, email: 'you@example.com');

    expect(requests.map((r) => r.url.path), ['/api/auth/login', '/api/me']);
    expect(jsonDecode(requests[0].body), {'email': 'you@example.com', 'name': 'You'});
    expect(requests[1].headers['Authorization'], 'Bearer session-1');
    expect(find.text('Welcome, You'), findsOneWidget);
    expect(find.text('you@example.com'), findsOneWidget);
    expect(find.text('demo-user-1'), findsOneWidget);
  });

  testWidgets('a backend error is shown and the form can be sent again', (tester) async {
    await tester.pumpWidget(
      _app((_) async => _json(400, {'error': 'A valid email is required.'})),
    );

    await _fillAndSubmit(tester, email: 'you@example.com');

    expect(find.text('The backend answered 400'), findsOneWidget);
    expect(find.text('A valid email is required.'), findsOneWidget);
    expect(
      tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Continue')).onPressed,
      isNotNull,
    );
  });

  testWidgets('an unreachable backend is named as such', (tester) async {
    await tester.pumpWidget(_app((_) async => throw http.ClientException('Connection refused')));

    await _fillAndSubmit(tester, email: 'you@example.com');

    expect(find.text('Backend not reachable'), findsOneWidget);
    expect(find.textContaining('http://backend.test'), findsOneWidget);
  });
}

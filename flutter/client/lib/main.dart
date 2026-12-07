import 'package:flutter/material.dart';

import 'api/backend_api.dart';
import 'config.dart';
import 'screens/home_screen.dart';
import 'theme.dart';

void main() {
  runApp(DemoApp(api: BackendApi(baseUrl: AppConfig.backendUrl)));
}

class DemoApp extends StatelessWidget {
  const DemoApp({super.key, required this.api});

  final BackendApi api;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Demo App',
      debugShowCheckedModeBanner: false,
      theme: appTheme(),
      home: HomeScreen(api: api),
    );
  }
}

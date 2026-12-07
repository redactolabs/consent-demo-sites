import 'package:flutter/foundation.dart';

/// The app's only setting: where the company's own backend runs.
///
/// Set it at build time: `flutter run --dart-define=BACKEND_URL=http://192.168.1.20:3000`.
abstract final class AppConfig {
  static const String _fromDefine = String.fromEnvironment('BACKEND_URL');

  static Uri get backendUrl => backendUrlFor(_fromDefine, defaultTargetPlatform);

  /// The Android emulator reaches the host machine at 10.0.2.2; the iOS
  /// simulator shares the Mac's network, so localhost works there.
  @visibleForTesting
  static Uri backendUrlFor(String fromDefine, TargetPlatform platform) {
    final value = fromDefine.trim();
    if (value.isNotEmpty) return Uri.parse(value.replaceFirst(RegExp(r'/+$'), ''));
    return platform == TargetPlatform.android
        ? Uri.parse('http://10.0.2.2:3000')
        : Uri.parse('http://localhost:3000');
  }
}

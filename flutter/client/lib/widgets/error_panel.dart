import 'package:flutter/material.dart';

import '../api/backend_api.dart';
import '../theme.dart';

/// Explains a failure: a title that names what went wrong, and the backend's
/// own message.
class ErrorPanel extends StatelessWidget {
  const ErrorPanel({super.key, required this.error, this.action});

  final Object error;

  /// An optional button, for example Try again.
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final (title, message) = describe(error);
    final textTheme = Theme.of(context).textTheme;
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.error.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.error.withValues(alpha: 0.3)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.error_outline_rounded, color: AppColors.error, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    title,
                    style: textTheme.titleSmall?.copyWith(
                      color: AppColors.error,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(message, style: textTheme.bodyMedium?.copyWith(color: AppColors.navy)),
            if (action case final action?) ...[const SizedBox(height: 12), action],
          ],
        ),
      ),
    );
  }

  /// Title and message for any error the app can meet.
  static (String, String) describe(Object error) {
    return switch (error) {
      BackendException(statusCode: 0, :final message) => ('Backend not reachable', message),
      BackendException(isSessionExpired: true) => (
        'Signed out',
        'Your session has ended. Sign in again to continue.',
      ),
      BackendException(:final statusCode, :final message) => (
        'The backend answered $statusCode',
        message,
      ),
      _ => ('Something went wrong', '$error'),
    };
  }
}

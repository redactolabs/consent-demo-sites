import 'dart:async';

import 'package:flutter/material.dart';

import '../api/backend_api.dart';
import '../session.dart';
import '../theme.dart';
import '../widgets/error_panel.dart';
import 'dashboard_screen.dart';
import 'home_screen.dart';

/// Sends the user back to sign up after the backend dropped their session (a 401).
void signInAgain(BuildContext context, BackendApi api) {
  Navigator.of(context)
    ..pushAndRemoveUntil(
      MaterialPageRoute<void>(builder: (_) => HomeScreen(api: api)),
      (_) => false,
    )
    ..push(MaterialPageRoute<void>(builder: (_) => SignUpScreen(api: api, sessionEnded: true)));
}

/// Name and email. [_SignUpScreenState._submit] logs in and opens the dashboard.
class SignUpScreen extends StatefulWidget {
  const SignUpScreen({super.key, required this.api, this.sessionEnded = false});

  final BackendApi api;

  /// Shows a note that the previous session ended.
  final bool sessionEnded;

  @override
  State<SignUpScreen> createState() => _SignUpScreenState();
}

class _SignUpScreenState extends State<SignUpScreen> {
  static final RegExp _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();

  /// What the app is doing right now, shown under the button. Null when idle.
  String? _step;
  Object? _error;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _error = null;
      _step = 'Signing in…';
    });

    try {
      final login = await widget.api.login(
        email: _emailController.text.trim(),
        name: _nameController.text.trim(),
      );
      final session = DemoSession(sessionToken: login.sessionToken, user: login.user);
      if (!mounted) return;
      unawaited(
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute<void>(
            builder: (_) => DashboardScreen(api: widget.api, session: session),
          ),
          (_) => false,
        ),
      );
    } on BackendException catch (error) {
      if (mounted) setState(() => _error = error);
    } finally {
      if (mounted) setState(() => _step = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final busy = _step != null;
    final error = _error;

    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Create your account',
                  style: textTheme.headlineMedium?.copyWith(
                    color: AppColors.navy,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'No password: this demo signs you in with your email.',
                  style: textTheme.bodyLarge?.copyWith(color: AppColors.muted),
                ),
                if (widget.sessionEnded) ...[
                  const SizedBox(height: 16),
                  const _Note(text: 'Your session ended. Sign up again to continue.'),
                ],
                const SizedBox(height: 28),
                TextFormField(
                  controller: _nameController,
                  enabled: !busy,
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  autofillHints: const [AutofillHints.name],
                  decoration: const InputDecoration(
                    labelText: 'Name',
                    prefixIcon: Icon(Icons.person_outline_rounded),
                  ),
                  validator: (value) => (value ?? '').trim().isEmpty ? 'Enter your name' : null,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _emailController,
                  enabled: !busy,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  textInputAction: TextInputAction.done,
                  autofillHints: const [AutofillHints.email],
                  onFieldSubmitted: (_) => _submit(),
                  decoration: const InputDecoration(
                    labelText: 'Email',
                    hintText: 'you@example.com',
                    prefixIcon: Icon(Icons.email_outlined),
                  ),
                  validator: (value) {
                    final email = (value ?? '').trim();
                    if (email.isEmpty) return 'Enter your email';
                    if (!_emailPattern.hasMatch(email)) return 'Enter a valid email address';
                    return null;
                  },
                ),
                const SizedBox(height: 28),
                FilledButton(
                  onPressed: busy ? null : _submit,
                  child: busy
                      ? const SizedBox.square(
                          dimension: 22,
                          child: CircularProgressIndicator(strokeWidth: 2.5),
                        )
                      : const Text('Continue'),
                ),
                if (_step case final step?) ...[
                  const SizedBox(height: 12),
                  Text(
                    step,
                    textAlign: TextAlign.center,
                    style: textTheme.bodyMedium?.copyWith(color: AppColors.muted),
                  ),
                ],
                if (error != null) ...[const SizedBox(height: 20), ErrorPanel(error: error)],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Note extends StatelessWidget {
  const _Note({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.amberLight,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          const Icon(Icons.info_outline_rounded, color: AppColors.amber, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text, style: const TextStyle(color: AppColors.navy)),
          ),
        ],
      ),
    );
  }
}

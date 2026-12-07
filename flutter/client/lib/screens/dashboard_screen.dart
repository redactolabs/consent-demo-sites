import 'dart:async';

import 'package:flutter/material.dart';

import '../api/backend_api.dart';
import '../api/models.dart';
import '../session.dart';
import '../theme.dart';
import '../widgets/error_panel.dart';
import 'home_screen.dart';
import 'signup_screen.dart';

/// Where a user lands after signing up. It asks the backend who the session
/// belongs to, so a session the backend has forgotten sends the user back to
/// sign up.
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key, required this.api, required this.session});

  final BackendApi api;
  final DemoSession session;

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  late Future<DemoUser> _me = _loadMe();
  bool _loggingOut = false;

  Future<DemoUser> _loadMe() async {
    try {
      return await widget.api.fetchMe(widget.session.sessionToken);
    } on BackendException catch (error) {
      if (error.isSessionExpired && mounted) signInAgain(context, widget.api);
      rethrow;
    }
  }

  Future<void> _logOut() async {
    setState(() => _loggingOut = true);
    try {
      await widget.api.logout(widget.session.sessionToken);
    } on BackendException catch (error) {
      // Signing out locally is what matters; a session the server already
      // dropped (401) or can't reach is gone from this app either way.
      debugPrint('Logout: $error');
    }
    if (!mounted) return;
    unawaited(
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute<void>(builder: (_) => HomeScreen(api: widget.api)),
        (_) => false,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Demo App', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          IconButton(
            tooltip: 'Log out',
            onPressed: _loggingOut ? null : _logOut,
            icon: _loggingOut
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: FutureBuilder<DemoUser>(
          future: _me,
          builder: (context, snapshot) => switch (snapshot) {
            AsyncSnapshot(hasData: true, :final data?) => _Account(user: data),
            AsyncSnapshot(hasError: true, :final error?) => ListView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
              children: [
                ErrorPanel(
                  error: error,
                  action: FilledButton(
                    onPressed: () => setState(() {
                      _me = _loadMe();
                    }),
                    child: const Text('Try again'),
                  ),
                ),
              ],
            ),
            _ => const Center(
              child: CircularProgressIndicator(semanticsLabel: 'Loading your account'),
            ),
          },
        ),
      ),
    );
  }
}

/// The signed-in user: name, email and the backend's user ID.
class _Account extends StatelessWidget {
  const _Account({required this.user});

  final DemoUser user;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
      children: [
        Row(
          children: [
            CircleAvatar(
              radius: 24,
              backgroundColor: AppColors.amber,
              child: Text(
                user.name.isEmpty ? '?' : user.name.characters.first.toUpperCase(),
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Welcome, ${user.name}',
                    style: textTheme.titleMedium?.copyWith(
                      color: AppColors.navy,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    user.email,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodyMedium?.copyWith(color: AppColors.muted),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 20),
        const _WelcomeCard(),
        const SizedBox(height: 20),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.badge_outlined, color: AppColors.amber),
                    SizedBox(width: 10),
                    Text(
                      'Your account',
                      style: TextStyle(
                        color: AppColors.navy,
                        fontSize: 17,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text('User ID', style: textTheme.labelMedium?.copyWith(color: AppColors.muted)),
                const SizedBox(height: 2),
                SelectableText(
                  user.id,
                  style: textTheme.bodyMedium?.copyWith(
                    color: AppColors.navy,
                    fontFamily: 'monospace',
                    fontFamilyFallback: const ['Menlo', 'Courier'],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// The dashboard's welcome banner.
class _WelcomeCard extends StatelessWidget {
  const _WelcomeCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF1E2130), Color(0xFF2D3142), Color(0xFF3A2E28)],
        ),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'DASHBOARD',
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.6),
              fontSize: 11,
              fontWeight: FontWeight.w600,
              letterSpacing: 1.2,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            "You're signed in. Your account details are below.",
            style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}

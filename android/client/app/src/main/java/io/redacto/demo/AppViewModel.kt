package io.redacto.demo

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import io.redacto.demo.data.BackendApi
import io.redacto.demo.data.BackendException
import io.redacto.demo.data.User
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class Screen { Home, SignUp, Dashboard }

/** An error to show on screen, with a hint about what to check when there is one. */
data class UiError(val message: String, val hint: String? = null)

data class UiState(
    val screen: Screen = Screen.Home,
    /** What the app is waiting for (a progress label), or null when idle. */
    val loading: String? = null,
    /** The signed-in user, as `GET /api/me` reports them. */
    val user: User? = null,
    val error: UiError? = null,
)

/**
 * The app's journey: sign up (demo login) → keep the session → load the
 * profile for the dashboard → log out. A 401 from the backend at any point
 * means the session is gone: forget it and send the user back to sign-up.
 */
class AppViewModel(private val api: BackendApi) : ViewModel() {

    private val _state = MutableStateFlow(UiState())
    val state: StateFlow<UiState> = _state.asStateFlow()

    /** The demo server's session. Kept in memory: closing the app signs you out. */
    private var sessionToken: String? = null

    /** Cancelled on log out, so a late answer can't bring back a closed session. */
    private var profileJob: Job? = null

    fun openSignUp() = _state.update { it.copy(screen = Screen.SignUp, error = null) }

    fun backToHome() = _state.update { it.copy(screen = Screen.Home, error = null) }

    /** Demo login, then straight to the dashboard with the new session. */
    fun signUp(name: String, email: String) {
        if (_state.value.loading != null) return
        _state.update { it.copy(loading = "Signing in…", error = null) }
        viewModelScope.launch {
            try {
                val login = api.login(email.trim(), name.trim().ifEmpty { null })
                sessionToken = login.sessionToken
                _state.update { it.copy(screen = Screen.Dashboard, loading = null) }
                loadProfile()
            } catch (e: BackendException) {
                Log.w(TAG, "Sign-up failed: ${e.status} ${e.message}")
                _state.update { it.copy(loading = null, error = e.toUiError()) }
            }
        }
    }

    /** Reads who is signed in from `GET /api/me`. Also the dashboard's "Try again". */
    fun loadProfile() {
        val session = sessionToken ?: return
        _state.update { it.copy(loading = "Loading your account…", error = null) }
        profileJob?.cancel()
        profileJob = viewModelScope.launch {
            try {
                val user = api.me(session)
                _state.update { it.copy(loading = null, user = user) }
            } catch (e: BackendException) {
                Log.w(TAG, "Loading the profile failed: ${e.status} ${e.message}")
                if (e.isSessionGone) {
                    sessionToken = null
                    _state.update { UiState(screen = Screen.SignUp, error = e.toUiError()) }
                } else {
                    _state.update { it.copy(loading = null, error = e.toUiError()) }
                }
            }
        }
    }

    /** Forgets the session here first, then tells the server. */
    fun logOut() {
        val session = sessionToken
        sessionToken = null
        profileJob?.cancel()
        profileJob = null
        _state.update { UiState() }
        if (session == null) return
        viewModelScope.launch {
            try {
                api.logout(session)
            } catch (e: BackendException) {
                // Already forgotten here, and the server drops in-memory sessions on restart.
                Log.w(TAG, "Logout call failed: ${e.status} ${e.message}")
            }
        }
    }

    fun dismissError() = _state.update { it.copy(error = null) }

    private companion object {
        const val TAG = "DemoApp"
    }
}

/** Adds a hint for the two failures a new setup hits most: no server, and a lost session. */
internal fun BackendException.toUiError(): UiError = when {
    isSessionGone -> UiError(message, hint = "Your session on the demo server ended (did it restart?). Sign up again.")
    status == 0 -> UiError(
        message,
        hint = "Is the demo server running, and is the app's backend URL right? See README, Troubleshooting.",
    )
    else -> UiError(message)
}

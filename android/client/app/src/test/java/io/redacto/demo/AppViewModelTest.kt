package io.redacto.demo

import io.redacto.demo.data.BackendApi
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import kotlinx.coroutines.withTimeout
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class AppViewModelTest {

    private lateinit var server: MockWebServer
    private lateinit var vm: AppViewModel

    @Before
    fun setUp() {
        Dispatchers.setMain(UnconfinedTestDispatcher())
        server = MockWebServer()
        server.start()
        vm = AppViewModel(BackendApi(server.url("/").toString().trimEnd('/')))
    }

    @After
    fun tearDown() {
        server.shutdown()
        Dispatchers.resetMain()
    }

    @Test
    fun `sign-up keeps the session and shows the user on the dashboard`() = runBlocking {
        signUpToDashboard()

        val state = vm.state.value
        assertEquals(Screen.Dashboard, state.screen)
        assertEquals("u1", state.user?.id)
        assertNull(state.error)

        val login = request()
        assertEquals("/api/auth/login", login.path)
        assertEquals("""{"email":"you@example.com","name":"Ada"}""", login.body.readUtf8())
        val me = request()
        assertEquals("/api/me", me.path)
        assertEquals("Bearer s1", me.getHeader("Authorization"))
    }

    @Test
    fun `a refused sign-up stays on the form with the server's message`() = runBlocking {
        server.enqueue(json(400, """{"error":"A valid email is required."}"""))

        vm.openSignUp()
        vm.signUp("", "not-an-email")
        val state = awaitState { it.error != null }

        assertEquals(Screen.SignUp, state.screen)
        assertNull(state.loading)
        assertNull(state.user)
        assertEquals("A valid email is required.", state.error?.message)
    }

    @Test
    fun `an unreachable server says so and points at the backend URL`() = runBlocking {
        val offline = AppViewModel(BackendApi("http://127.0.0.1:1"))

        offline.openSignUp()
        offline.signUp("Ada", "you@example.com")
        val state = withTimeout(5_000) { offline.state.first { it.error != null } }

        assertTrue(state.error?.message.orEmpty().startsWith("Could not reach the demo server at http://127.0.0.1:1"))
        assertTrue(state.error?.hint.orEmpty().contains("backend URL"))
    }

    @Test
    fun `a 401 forgets the session and sends the user back to sign-up`() = runBlocking {
        server.enqueue(ok(LOGIN))
        server.enqueue(json(401, """{"error":"Not signed in. Log in again."}"""))

        vm.openSignUp()
        vm.signUp("Ada", "you@example.com")
        val state = awaitState { it.error != null }

        assertEquals(Screen.SignUp, state.screen)
        assertNull(state.user)
        assertEquals("Not signed in. Log in again.", state.error?.message)
        assertTrue(state.error?.hint.orEmpty().contains("Sign up again"))

        // The session is gone, so logging out has nothing to tell the server.
        vm.logOut()
        repeat(2) { request() }
        assertNull(server.takeRequest(200, TimeUnit.MILLISECONDS))
    }

    @Test
    fun `a profile that fails to load can be tried again`() = runBlocking {
        server.enqueue(ok(LOGIN))
        server.enqueue(json(500, """{"error":"Internal error."}"""))

        vm.openSignUp()
        vm.signUp("Ada", "you@example.com")
        val failed = awaitState { it.error != null }
        assertEquals(Screen.Dashboard, failed.screen)
        assertNull(failed.user)

        server.enqueue(ok(ME))
        vm.loadProfile()
        assertEquals("you@example.com", awaitState { it.user != null }.user?.email)
    }

    @Test
    fun `log out tells the server and goes home`() = runBlocking {
        signUpToDashboard()
        repeat(2) { request() }
        server.enqueue(MockResponse().setResponseCode(204))

        vm.logOut()

        assertEquals(UiState(), vm.state.value)
        val logout = request()
        assertEquals("/api/auth/logout", logout.path)
        assertEquals("Bearer s1", logout.getHeader("Authorization"))
    }

    private suspend fun signUpToDashboard() {
        server.enqueue(ok(LOGIN))
        server.enqueue(ok(ME))
        vm.openSignUp()
        vm.signUp("Ada", "you@example.com")
        awaitState { it.user != null }
    }

    private fun request(): RecordedRequest =
        requireNotNull(server.takeRequest(5, TimeUnit.SECONDS)) { "No request reached the mock server" }

    private suspend fun awaitState(predicate: (UiState) -> Boolean): UiState =
        withTimeout(5_000) { vm.state.first(predicate) }

    private fun ok(body: String) = json(200, body)

    private fun json(code: Int, body: String) =
        MockResponse().setResponseCode(code).setHeader("Content-Type", "application/json").setBody(body)

    private companion object {
        const val USER = """{"id":"u1","email":"you@example.com","name":"Ada"}"""
        const val LOGIN = """{"session_token":"s1","user":$USER}"""
        const val ME = """{"user":$USER}"""
    }
}

package io.redacto.demo.data

import io.redacto.demo.toUiError
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Before
import org.junit.Test

class BackendApiTest {

    private lateinit var server: MockWebServer
    private lateinit var api: BackendApi

    @Before
    fun setUp() {
        server = MockWebServer()
        server.start()
        api = BackendApi(server.url("/").toString().trimEnd('/'))
    }

    @After
    fun tearDown() {
        server.shutdown()
    }

    @Test
    fun `login sends the email and name and reads the session`() = runTest {
        server.enqueue(json(200, """{"session_token":"s1","user":{"id":"u1","email":"a@example.com","name":"Ada"}}"""))

        val login = api.login("a@example.com", "Ada")

        assertEquals("s1", login.sessionToken)
        val request = server.takeRequest()
        assertEquals("POST", request.method)
        assertEquals("/api/auth/login", request.path)
        assertEquals("""{"email":"a@example.com","name":"Ada"}""", request.body.readUtf8())
        assertNull(request.getHeader("Authorization"))
    }

    @Test
    fun `me sends the session as a bearer token and reads the user`() = runTest {
        server.enqueue(json(200, """{"user":{"id":"u1","email":"a@example.com","name":"Ada","extra":1}}"""))

        val user = api.me("session-1")

        assertEquals(User("u1", "a@example.com", "Ada"), user)
        val request = server.takeRequest()
        assertEquals("GET", request.method)
        assertEquals("/api/me", request.path)
        assertEquals("Bearer session-1", request.getHeader("Authorization"))
    }

    @Test
    fun `logout sends the session and accepts an empty 204`() = runTest {
        server.enqueue(MockResponse().setResponseCode(204))

        api.logout("session-1")

        val request = server.takeRequest()
        assertEquals("/api/auth/logout", request.path)
        assertEquals("Bearer session-1", request.getHeader("Authorization"))
    }

    @Test
    fun `a 401 means the session is gone`() = runTest {
        server.enqueue(json(401, """{"error":"Not signed in. Log in again."}"""))

        val error = expectFailure { api.me("expired") }

        assertTrue(error.isSessionGone)
        assertEquals("Not signed in. Log in again.", error.message)
        assertTrue(error.toUiError().hint.orEmpty().contains("Sign up again"))
    }

    @Test
    fun `a body that is not the server's JSON still gives a readable error`() = runTest {
        server.enqueue(MockResponse().setResponseCode(502).setBody("<html>Bad Gateway</html>"))

        val error = expectFailure { api.me("session-1") }

        assertEquals(502, error.status)
        assertEquals("The demo server answered HTTP 502.", error.message)
        assertNull(error.toUiError().hint)
    }

    @Test
    fun `a 200 the app can't read is an error, not a crash`() = runTest {
        server.enqueue(json(200, """{"unexpected":true}"""))

        val error = expectFailure { api.login("a@example.com", null) }

        assertEquals(0, error.status)
        assertEquals("The demo server sent a response this app does not understand.", error.message)
    }

    @Test
    fun `an unreachable server is status 0`() = runTest {
        val unreachable = BackendApi("http://127.0.0.1:1")

        val error = expectFailure { unreachable.login("a@example.com", null) }

        assertEquals(0, error.status)
        assertTrue(error.message.startsWith("Could not reach the demo server at http://127.0.0.1:1"))
    }

    @Test
    fun `parseError reads the error shape directly`() {
        val error = BackendApi.parseError(400, """{"error":"A valid email is required."}""")
        assertEquals(400, error.status)
        assertEquals("A valid email is required.", error.message)
        assertEquals("The demo server answered HTTP 500.", BackendApi.parseError(500, "").message)
    }

    private fun json(code: Int, body: String) =
        MockResponse().setResponseCode(code).setHeader("Content-Type", "application/json").setBody(body)

    private suspend fun expectFailure(block: suspend () -> Unit): BackendException {
        try {
            block()
        } catch (e: BackendException) {
            return e
        }
        fail("Expected a BackendException")
        throw AssertionError()
    }
}

package io.redacto.demo.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import io.redacto.demo.AppViewModel
import io.redacto.demo.UiState

@Composable
fun SignUpScreen(state: UiState, vm: AppViewModel) {
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    val loading = state.loading
    val editable = loading == null

    BackHandler(enabled = editable, onBack = vm::backToHome)

    Page {
        TextButton(onClick = vm::backToHome, enabled = editable) { Text("← Back") }
        Text("Open an account", style = MaterialTheme.typography.headlineMedium)
        Text(
            "Demo sign-in: no password. Use any address, such as you@example.com.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        state.error?.let { ErrorCard(it, onDismiss = vm::dismissError) }

        OutlinedTextField(
            value = name,
            onValueChange = { name = it },
            label = { Text("Name") },
            singleLine = true,
            enabled = editable,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Email") },
            singleLine = true,
            enabled = editable,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Done),
            modifier = Modifier.fillMaxWidth(),
        )

        if (loading != null) {
            Progress(loading)
        } else {
            Button(
                onClick = { vm.signUp(name, email) },
                enabled = email.isNotBlank(),
                modifier = Modifier.fillMaxWidth(),
            ) { Text("Sign up") }
        }
    }
}

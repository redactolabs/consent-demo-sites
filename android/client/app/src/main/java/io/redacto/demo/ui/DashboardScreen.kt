package io.redacto.demo.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import io.redacto.demo.AppViewModel
import io.redacto.demo.UiState
import io.redacto.demo.data.User

@Composable
fun DashboardScreen(state: UiState, vm: AppViewModel) {
    val user = state.user
    val loading = state.loading
    Page {
        Text(
            if (user != null) "Welcome, ${user.name}" else "Your account",
            style = MaterialTheme.typography.headlineMedium,
        )

        state.error?.let { ErrorCard(it, onDismiss = vm::dismissError) }

        when {
            loading != null -> Progress(loading)
            user != null -> AccountCard(user)
            else -> Button(onClick = vm::loadProfile, modifier = Modifier.fillMaxWidth()) { Text("Try again") }
        }

        OutlinedButton(onClick = vm::logOut, modifier = Modifier.fillMaxWidth()) { Text("Log out") }
    }
}

@Composable
private fun AccountCard(user: User) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Signed in as", style = MaterialTheme.typography.titleSmall)
            Field(label = "Name", value = user.name)
            Field(label = "Email", value = user.email)
            Field(label = "User ID", value = user.id)
        }
    }
}

@Composable
private fun Field(label: String, value: String) {
    Column {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.bodyLarge)
    }
}

package org.physiotherapy.model

data class Exercise(val id: String, val title: String, val category: String, val updatedAt: Long)
data class PlanItem(val exerciseId: String, val section: String, val sets: Int = 0, val repetitions: Int = 0, val durationSeconds: Int = 0, val restSeconds: Int = 0)
data class Plan(val id: String, val title: String, val updatedAt: Long, val items: List<PlanItem>)
data class Library(val schemaVersion: Int = 1, val exercises: List<Exercise>, val plans: List<Plan>)
enum class ClientMode { ADMIN, RECIPIENT }

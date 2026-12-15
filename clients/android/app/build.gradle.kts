plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "org.physiotherapy"
    compileSdk = 35
    defaultConfig {
        applicationId = "org.physiotherapy"
        minSdk = 26
        targetSdk = 35
        versionCode = 4
        versionName = "0.4.0"
    }
    flavorDimensions += "mode"
    productFlavors {
        create("admin") { dimension = "mode"; applicationIdSuffix = ".admin"; resValue("string", "app_name", "Physiotherapy Administrator"); buildConfigField("boolean", "CAN_EDIT", "true") }
        create("recipient") { dimension = "mode"; applicationIdSuffix = ".recipient"; resValue("string", "app_name", "Physiotherapy Odbiorca"); buildConfigField("boolean", "CAN_EDIT", "false") }
    }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].java.srcDir("../src/main/kotlin")
}


dependencies { testImplementation("junit:junit:4.13.2") }

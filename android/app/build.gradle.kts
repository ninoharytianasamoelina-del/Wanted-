plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.nino.allinone"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.nino.allinone"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.3.0"

        // Configurez l'URL publiée de votre serveur NINÔ ALL-IN-ONE
        buildConfigField(
            "String",
            "NINO_APP_URL",
            "\"https://ais-pre-xwi7fsiabdcxvng2hzofej-745424980756.europe-west2.run.app\""
        )
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
}

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.gms.google-services")
}

android {
    namespace = "com.mammies.kidssafety"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.mammies.kidssafety"
        minSdk = 26
        targetSdk = 34
        versionCode = 5
        versionName = "1.2.2"

        // Flip to true only after adding the store SDK & merchant verification config
        buildConfigField("boolean", "ENABLE_HUAWEI_IAP", "false")
        buildConfigField("boolean", "ENABLE_SAMSUNG_IAP", "false")
        buildConfigField("boolean", "XPAY_CHECKOUT_ENABLED", "false")
    }

    flavorDimensions += "edition"
    productFlavors {
        create("lite") {
            dimension = "edition"
            // Self-install edition: excludes BIND_ACCESSIBILITY_SERVICE to avoid Play Protect hard-blocks
            buildConfigField("boolean", "ENABLE_ACCESSIBILITY_BLOCKER", "false")
        }
        create("full") {
            dimension = "edition"
            // Official store edition: includes full Accessibility app blocker
            buildConfigField("boolean", "ENABLE_ACCESSIBILITY_BLOCKER", "true")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        val keystorePath = System.getenv("KEYSTORE_PATH")
        val keystorePassword = System.getenv("KEYSTORE_PASSWORD")
        val keyAliasName = System.getenv("KEY_ALIAS")
        val keyPasswordValue = System.getenv("KEY_PASSWORD")

        if (!keystorePath.isNullOrBlank() &&
            !keystorePassword.isNullOrBlank() &&
            !keyAliasName.isNullOrBlank() &&
            !keyPasswordValue.isNullOrBlank()
        ) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = keystorePassword
                keyAlias = keyAliasName
                keyPassword = keyPasswordValue
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfigs.findByName("release")?.let { signingConfig = it }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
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
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.browser:browser:1.8.0")
    implementation("com.google.android.material:material:1.12.0")

    // Firebase BOM + Auth + Firestore + Cloud Messaging (FCM)
    implementation(platform("com.google.firebase:firebase-bom:33.5.1"))
    implementation("com.google.firebase:firebase-auth-ktx")
    implementation("com.google.firebase:firebase-firestore-ktx")
    implementation("com.google.firebase:firebase-messaging-ktx")

    // Google Sign-In + GPS Location
    implementation("com.google.android.gms:play-services-auth:21.2.0")
    implementation("com.google.android.gms:play-services-location:21.3.0")

    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
}

# Conteneur Android Natif — Wanted (Bulle Flottante Externe)

Ce dossier contient le projet Android natif Kotlin permettant d'exécuter **Wanted** avec une **véritable bulle flottante système** visible par-dessus les autres applications Android.

## Fonctionnalités natives incluses
- `AndroidManifest.xml` : Déclaration des permissions `SYSTEM_ALERT_WINDOW` (*Afficher par-dessus les autres applications*), `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `INTERNET`.
- `MainActivity.kt` : Conteneur WebView complet avec demande d'autorisation système `Settings.ACTION_MANAGE_OVERLAY_PERMISSION` et démarrage automatique du service lorsque l'application passe en arrière-plan (`onStop`).
- `NinoFloatingBubbleService.kt` : Service Android en premier plan (`WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY`) affichant la bulle ronde violet et doré déplaçable à l'écran et ouvrant une fenêtre flottante WebView contenant les 4 modules fonctionnels.

## Compilation APK (Android Studio)
1. Ouvrir le dossier `/android` dans **Android Studio**.
2. Vérifier `NINO_APP_URL` dans `app/build.gradle.kts`.
3. Compiler l'APK (`Build > Build Bundle(s) / APK(s) > Build APK(s)`) et installer sur un téléphone Android (Android 8.0+).
4. Lors du premier lancement, accepter l'autorisation **Afficher par-dessus les autres applications**.

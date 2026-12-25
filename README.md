# Robotest Android demo

Try a checkout flow without a backend, credentials or real payments. Open the cart, tap **Place order** and check for **Order confirmed**.

- [Android screen](app/CheckoutActivity.java)
- [Acceptance flow](.robotest/tests/checkout/Payment/RT-1.yaml)
- [Review the demo change](https://github.com/m-nikhil/robotest-android-demo/pulls)

## Build locally

Install JDK 17, Android SDK Platform 35, Build Tools 35.0.0, zip and OpenSSL. Set ANDROID_HOME to the SDK directory.

    ./build.sh
    adb install checkout.apk

Each build uses a temporary signing key. Uninstall an earlier demo build before installing another. The shared Robotest workspace shows illustrative results. This repository has no connected paid device workflow.

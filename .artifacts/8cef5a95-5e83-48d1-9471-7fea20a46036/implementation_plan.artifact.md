# Implementation Plan - Fix Android Build Configuration

This plan addresses the critical Gradle build failure caused by malformed paths and missing project properties.

## User Review Required

> [!IMPORTANT]
> **Environment Variables**: You have an environment variable named `java home` (with a space) pointing to `.../jdk-26/bin`.
> 1. Please rename this to `JAVA_HOME` in your System Environment Variables.
> 2. Change the value to `C:\Program Files\Eclipse Adoptium\jdk-17.0.20.8-hotspot` (remove the `\bin` suffix).
> 3. This plan fixes the code-level issues, but a correct `JAVA_HOME` is essential for long-term stability.

## Proposed Changes

### Android Build Configuration

#### [MODIFY] [build.gradle](file:///C:/civic__careee/android/build.gradle)
- Add the `ext` block to define `compileSdkVersion`, `targetSdkVersion`, `minSdkVersion`, `buildToolsVersion`, and `ndkVersion`.
- These values will be aligned with Expo SDK 54 defaults to ensure compatibility.

#### [MODIFY] [app/build.gradle](file:///C:/civic__careee/android/app/build.gradle)
- Remove the manual `hermesCommand` override which contains the malformed `%OS-BIN%` string.
- Remove redundant `reactNativeDir` and `codegenDir` overrides that are now handled automatically by the React Native Gradle Plugin.

## Verification Plan

### Automated Tests
- Run `npx tsc --noEmit` to ensure no regression in TypeScript.
- Run `.\gradlew.bat app:assembleDebug --stacktrace` from the `android` directory to verify the fix.

### Manual Verification
- Verify the build output in `android/app/build/outputs/apk/debug/`.

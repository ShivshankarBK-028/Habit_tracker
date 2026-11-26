@echo off
setlocal
set WRAPPER_JAR=%~dp0.mvn\wrapper\maven-wrapper.jar
if not exist "%WRAPPER_JAR%" (
  echo Maven Wrapper JAR is missing. Restore backend/.mvn/wrapper/maven-wrapper.jar.
  exit /b 1
)
if defined JAVA_HOME (
  set JAVA_CMD=%JAVA_HOME%\bin\java.exe
) else (
  set JAVA_CMD=java
)
"%JAVA_CMD%" -Dmaven.multiModuleProjectDirectory=%~dp0 -classpath "%WRAPPER_JAR%" org.apache.maven.wrapper.MavenWrapperMain %*
endlocal

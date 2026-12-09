FROM eclipse-temurin:17-jdk AS build

WORKDIR /app

COPY . .

RUN chmod +x gradlew \
    && sed -i 's/\r$//' gradlew \
    && ./gradlew --no-daemon bootJar

FROM eclipse-temurin:17-jre

WORKDIR /app

ENV TZ=America/Fortaleza

RUN groupadd --system spring \
    && useradd --system --gid spring spring

COPY --from=build /app/build/libs/*.jar app.jar

USER spring

EXPOSE 8761

ENTRYPOINT ["java", "-jar", "app.jar"]

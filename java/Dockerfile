FROM eclipse-temurin:21-jre

WORKDIR /var/lib/loja
COPY target/*.jar /opt/loja/loja-api.jar

USER 992:992
EXPOSE 8080

ENTRYPOINT ["java", "-Xmx256m", "-jar", "/opt/loja/loja-api.jar"]
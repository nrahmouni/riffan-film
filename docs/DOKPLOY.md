# Despliegue independiente en Contabo
El repositorio nrahmouni/riffan-film se despliega como proyecto independiente. No modificar Riffan TV.
1. Crear proyecto Riffan Film, aplicación riffan-film-web.
2. Seleccionar GitHub, repositorio nrahmouni/riffan-film, rama main, Dockerfile, contexto /.
3. Puerto interno 3000, sin publicar puertos de bases de datos.
4. Asociar dominio propio. Propuesta: riffanfilm.duckdns.org (no verificada), apuntar al VPS y activar HTTPS.
5. Desplegar y comprobar logs, /api/health, /api/catalog, reproducción y certificado.
6. No necesita PostgreSQL ni Redis para el demo. Guardar credenciales futuras solo en Environment de Dokploy, nunca en Git. Crear usuario/base de datos dedicados y ACL Redis separada cuando se implementen adaptadores.

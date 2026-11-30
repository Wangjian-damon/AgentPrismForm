FROM node:20-alpine
WORKDIR /app
COPY server.mjs ./
COPY final.html ./final.html
EXPOSE 8080
ENV PORT=8080
CMD ["node", "server.mjs"]

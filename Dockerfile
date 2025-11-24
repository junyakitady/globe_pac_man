FROM google-22/nodejs22
WORKDIR /app
COPY . .
RUN npm install -g serve
# Cloud Run sets the PORT environment variable, default to 8080 if not set
ENV PORT=8080
CMD ["sh", "-c", "serve -s . -l $PORT"]

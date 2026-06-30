# Use official Python runtime
FROM python:3.10-slim

# Set the working directory
WORKDIR /workspace

# Copy your requirements and install them
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of your app code
COPY . .

# Command to run the FastAPI server on the Google Cloud port
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]

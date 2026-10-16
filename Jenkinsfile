
pipeline {
    agent any

    options {
        skipDefaultCheckout(true)
    }

    stages {
        stage('Checkout Repository') {
            steps {
                echo 'Checking out ProbeXpert repository...'
                checkout scm
            }
        }

        stage('Validate Repository') {
            steps {
                echo 'Validating ProbeXpert repository...'
                sh 'test -f docker-compose.yml'
                sh 'test -f README.md'
            }
        }

        stage('Gitleaks Security Scan') {
            steps {
                echo 'Scanning repository for exposed secrets...'
                sh 'docker run --rm -v "$WORKSPACE:/repo" -w /repo zricethezav/gitleaks:latest dir --redact .'
            }
        }

        stage('Validate Docker Compose') {
            steps {
                echo 'Validating Docker Compose configuration...'
                sh 'docker compose config'
            }
        }

        stage('CI Success') {
            steps {
                echo 'ProbeXpert CI validation passed.'
            }
        }
    }
}

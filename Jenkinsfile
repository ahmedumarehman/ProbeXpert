
pipeline {
    agent any

    environment {
    ZAP_API_KEY = credentials('ZAP_API_KEY')
}

    stages {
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
                sh 'docker run --rm -v "jenkins_home:/repo:ro" -w "/repo/workspace/ProbeXpert-CI" zricethezav/gitleaks:latest dir --redact .'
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

pipeline {
    agent any

    stages {
        stage('Validate Repository') {
            steps {
                echo 'Validating ProbeXpert repository...'
                sh 'test -f docker-compose.yml'
                sh 'test -f README.md'
            }
        }

        stage('CI Success') {
            steps {
                echo 'ProbeXpert CI validation passed.'
            }
        }
    }
}
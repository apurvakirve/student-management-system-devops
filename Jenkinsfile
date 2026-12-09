pipeline {
  agent any

  triggers {
    pollSCM('* * * * *')
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install Dependencies') {
      steps {
        dir('backend') {
          script {
            if (isUnix()) {
              sh 'npm ci'
            } else {
              bat 'npm ci'
            }
          }
        }
      }
    }

    stage('Run Jest Tests & Coverage') {
      steps {
        dir('backend') {
          script {
            if (isUnix()) {
              sh 'npm run test:coverage'
            } else {
              bat 'npm run test:coverage'
            }
          }
        }
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'backend/coverage/**', allowEmptyArchive: true
    }
  }
}

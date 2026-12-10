pipeline {
  agent any

  options {
    buildDiscarder(logRotator(numToKeepStr: '10'))
    disableConcurrentBuilds()
    timeout(time: 20, unit: 'MINUTES')
    timestamps()
  }

  triggers {
    pollSCM('H/2 * * * *')
  }

  environment {
    IMAGE_NAME = 'student-management-backend'
  }

  stages {
    stage('GitHub Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install Dependencies') {
      steps {
        dir('backend') {
          script {
            if (isUnix()) {
              sh 'node --version && npm --version && npm ci'
            } else {
              bat 'node --version && npm --version && npm ci'
            }
          }
        }
      }
    }

    stage('Run Tests') {
      steps {
        dir('backend') {
          script {
            if (isUnix()) {
              sh 'npm test'
            } else {
              bat 'npm test'
            }
          }
        }
      }
    }

    stage('Generate Test Coverage') {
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

    stage('Docker Build') {
      steps {
        withCredentials([usernamePassword(
          credentialsId: 'dockerhub-credentials',
          usernameVariable: 'ak3806',
          passwordVariable: ''
        )]) {
          dir('backend') {
            script {
              if (isUnix()) {
                sh """
                  docker build -t ${DOCKERHUB_USER}/${IMAGE_NAME}:${BUILD_NUMBER} .
                  docker tag ${DOCKERHUB_USER}/${IMAGE_NAME}:${BUILD_NUMBER} ${DOCKERHUB_USER}/${IMAGE_NAME}:latest
                """
              } else {
                bat """
                  docker build -t ${env.DOCKERHUB_USER}/${IMAGE_NAME}:${BUILD_NUMBER} .
                  docker tag ${env.DOCKERHUB_USER}/${IMAGE_NAME}:${BUILD_NUMBER} ${env.DOCKERHUB_USER}/${IMAGE_NAME}:latest
                """
              }
            }
          }
        }
      }
    }

    stage('Docker Hub Push') {
      steps {
        withCredentials([usernamePassword(
          credentialsId: 'dockerhub-credentials',
          usernameVariable: 'ak3806',
          passwordVariable: 'India@111'
        )]) {
          script {
            if (isUnix()) {
              sh """
                echo "$DOCKERHUB_PASS" | docker login -u "$DOCKERHUB_USER" --password-stdin
                docker push ${DOCKERHUB_USER}/${IMAGE_NAME}:${BUILD_NUMBER}
                docker push ${DOCKERHUB_USER}/${IMAGE_NAME}:latest
                docker logout
              """
            } else {
              bat """
                echo %DOCKERHUB_PASS% | docker login -u ${env.DOCKERHUB_USER} --password-stdin
                docker push ${env.DOCKERHUB_USER}/${IMAGE_NAME}:${BUILD_NUMBER}
                docker push ${env.DOCKERHUB_USER}/${IMAGE_NAME}:latest
                docker logout
              """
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
    success {
      echo "Pipeline succeeded: ${IMAGE_NAME}:${BUILD_NUMBER} and ${IMAGE_NAME}:latest built and pushed."
    }
    failure {
      echo "Pipeline failed. Check the stage logs above for details."
    }
  }
}

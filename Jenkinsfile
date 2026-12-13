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
    DOCKERHUB_CREDENTIALS = credentials('dockerhub-credentials')
    KUBECONFIG = 'C:\\Users\\kirve\\.kube\\config'
  }

  stages {
    stage('GitHub Checkout') {
      steps {
        echo '=== Stage 1: Checking out code from GitHub ==='
        checkout scm
      }
    }

    stage('Install Dependencies') {
      steps {
        echo '=== Stage 2: Installing npm dependencies ==='
        dir('backend') {
          bat 'node --version && npm --version && npm ci'
        }
      }
    }

    stage('Run Tests') {
      steps {
        echo '=== Stage 3: Running Automated Tests ==='
        dir('backend') {
          bat 'npm test'
        }
      }
    }

    stage('Generate Test Coverage') {
      steps {
        echo '=== Stage 4: Generating Test Coverage ==='
        dir('backend') {
          bat 'npm run test:coverage'
        }
      }
    }

    stage('SonarQube Analysis') {
      steps {
        echo '=== Stage 5: Running SonarQube Analysis ==='
        dir('backend') {
          script {
            def scannerHome = tool 'SonarScanner'
            withSonarQubeEnv('SonarQube-Local') {
              bat "\"${scannerHome}\\bin\\sonar-scanner.bat\""
            }
          }
        }
      }
    }

    stage('Docker Build') {
      steps {
        echo "=== Stage 5: Building Docker Image ${IMAGE_NAME}:${BUILD_NUMBER} ==="
        dir('backend') {
          bat "docker build -t %DOCKERHUB_CREDENTIALS_USR%/${IMAGE_NAME}:${BUILD_NUMBER} ."
          bat "docker tag %DOCKERHUB_CREDENTIALS_USR%/${IMAGE_NAME}:${BUILD_NUMBER} %DOCKERHUB_CREDENTIALS_USR%/${IMAGE_NAME}:latest"
        }
      }
    }

    stage('Docker Hub Push') {
      steps {
        echo '=== Stage 6: Authenticating and Pushing to Docker Hub ==='
        bat 'echo %DOCKERHUB_CREDENTIALS_PSW% | docker login -u %DOCKERHUB_CREDENTIALS_USR% --password-stdin'
        bat "docker push %DOCKERHUB_CREDENTIALS_USR%/${IMAGE_NAME}:${BUILD_NUMBER}"
        bat "docker push %DOCKERHUB_CREDENTIALS_USR%/${IMAGE_NAME}:latest"
        bat 'docker logout'
      }
    }

    stage('Deploy to Kubernetes') {
      steps {
        echo "=== Stage 7: Deploying ${IMAGE_NAME}:${BUILD_NUMBER} to Minikube ==="
        bat 'kubectl apply -f backend/k8s/namespace.yaml'
        bat 'kubectl apply -f backend/k8s/configmap.yaml'
        bat 'kubectl apply -f backend/k8s/deployment.yaml'
        bat 'kubectl apply -f backend/k8s/service.yaml'
        bat "kubectl set image deployment/student-management-backend student-management-backend=%DOCKERHUB_CREDENTIALS_USR%/${IMAGE_NAME}:${BUILD_NUMBER} -n student-management"
      }
    }

    stage('Verify Deployment Rollout') {
      steps {
        echo '=== Stage 8: Verifying Kubernetes Rollout ==='
        bat 'kubectl rollout status deployment/student-management-backend -n student-management --timeout=120s'
        bat 'kubectl get pods -n student-management'
        bat 'kubectl get services -n student-management'
      }
    }
  }

  post {
    always {
      echo '=== Stage 7: Archiving Coverage & Cleaning Up ==='
      archiveArtifacts artifacts: 'backend/coverage/**', allowEmptyArchive: true
    }
    success {
      echo "Pipeline SUCCESS: ${IMAGE_NAME}:${BUILD_NUMBER} and ${IMAGE_NAME}:latest built and pushed."
    }
    failure {
      echo 'Pipeline FAILED: Please inspect the logs above.'
    }
  }
}

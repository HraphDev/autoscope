terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {
  host = "npipe:////.//pipe//docker_engine"
}

variable "db_password" {
  type      = string
  sensitive = true
}

resource "docker_image" "postgres" {
  name         = "postgres:16-alpine"
  keep_locally = true
}

resource "docker_volume" "data" {
  name = "autoscope-tf-data"
}

resource "docker_container" "postgres" {
  name  = "autoscope-tf-postgres"
  image = docker_image.postgres.image_id
  env   = ["POSTGRES_DB=autoscope", "POSTGRES_USER=autoscope_user", "POSTGRES_PASSWORD=${var.db_password}"]

  ports {
    internal = 5432
    external = 5433
  }
  volumes {
    volume_name    = docker_volume.data.name
    container_path = "/var/lib/postgresql/data"
  }
}

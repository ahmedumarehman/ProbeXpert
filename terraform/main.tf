resource "docker_network" "probexpert_terraform" {
  name   = "probexpert-terraform-network"
  driver = "bridge"
}
Set-NetConnectionProfile -InterfaceAlias "Wi-Fi" -NetworkCategory Private -ErrorAction SilentlyContinue
Set-NetFirewallRule -DisplayName "CivicCare Expo 8081" -EdgeTraversalPolicy Allow -ErrorAction SilentlyContinue
Set-NetFirewallRule -DisplayName "CivicCare Backend 3001" -EdgeTraversalPolicy Allow -ErrorAction SilentlyContinue

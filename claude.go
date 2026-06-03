// Author: caizh <brookstscai@gmail.com>

package main

import (
	"encoding/json"
	"os"
	"path/filepath"
)

func claudeSettingsPath() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".claude", "settings.json"), nil
}

func applyClaudeProfile(p Profile) error {
	if p.ClaudeURL == "" && p.ClaudeKey == "" && p.ClaudeModel == "" {
		return nil
	}

	path, err := claudeSettingsPath()
	if err != nil {
		return err
	}

	var settings map[string]interface{}
	data, err := os.ReadFile(path)
	if err != nil && !os.IsNotExist(err) {
		return err
	}
	if len(data) > 0 {
		if err := json.Unmarshal(data, &settings); err != nil {
			return err
		}
	}
	if settings == nil {
		settings = map[string]interface{}{}
	}

	env, _ := settings["env"].(map[string]interface{})
	if env == nil {
		env = map[string]interface{}{}
	}

	if p.ClaudeURL != "" {
		env["ANTHROPIC_BASE_URL"] = p.ClaudeURL
	}
	if p.ClaudeKey != "" {
		env["ANTHROPIC_AUTH_TOKEN"] = p.ClaudeKey
	}
	if p.ClaudeModel != "" {
		env["ANTHROPIC_MODEL"] = p.ClaudeModel
		settings["model"] = p.ClaudeModel
	}
	settings["env"] = env

	out, err := json.MarshalIndent(settings, "", "  ")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	return os.WriteFile(path, out, 0644)
}

func readClaudeProfile() (url, key, model string) {
	path, err := claudeSettingsPath()
	if err != nil {
		return
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return
	}
	var settings map[string]interface{}
	if err := json.Unmarshal(data, &settings); err != nil {
		return
	}
	env, _ := settings["env"].(map[string]interface{})
	if env != nil {
		url, _ = env["ANTHROPIC_BASE_URL"].(string)
		key, _ = env["ANTHROPIC_AUTH_TOKEN"].(string)
		model, _ = env["ANTHROPIC_MODEL"].(string)
	}
	return
}

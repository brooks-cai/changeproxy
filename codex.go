// Author: caizh <brookstscai@gmail.com>

package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"

	toml "github.com/pelletier/go-toml"
)

func codexHomeDir() (string, error) {
	if home := strings.TrimSpace(os.Getenv("CODEX_HOME")); home != "" {
		return home, nil
	}

	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".codex"), nil
}

func codexConfigPath() (string, error) {
	home, err := codexHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, "config.toml"), nil
}

func codexAuthPath() (string, error) {
	home, err := codexHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, "auth.json"), nil
}

func applyCodexProfile(p Profile) error {
	if p.CodexURL == "" && p.CodexKey == "" && p.CodexModel == "" && p.CodexReasoningEffort == "" {
		return nil
	}

	path, err := codexConfigPath()
	if err != nil {
		return err
	}

	var tree *toml.Tree
	data, err := os.ReadFile(path)
	if err != nil && !os.IsNotExist(err) {
		return err
	}
	if len(data) > 0 {
		tree, err = toml.LoadBytes(data)
		if err != nil {
			return err
		}
	} else {
		tree, err = toml.TreeFromMap(map[string]interface{}{})
		if err != nil {
			return err
		}
	}

	// Remove old provider section if provider name changed
	oldProvider, _ := tree.Get("model_provider").(string)
	if oldProvider != "" && oldProvider != p.Name {
		tree.Delete("model_providers." + oldProvider)
	}

	tree.Set("model_provider", p.Name)

	if p.CodexModel != "" {
		tree.Set("model", p.CodexModel)
	}
	if p.CodexReasoningEffort != "" {
		tree.Set("model_reasoning_effort", p.CodexReasoningEffort)
	}

	prefix := "model_providers." + p.Name
	tree.Set(prefix+".name", p.Name)
	if p.CodexURL != "" {
		tree.Set(prefix+".base_url", p.CodexURL)
	}
	tree.Set(prefix+".wire_api", "responses")
	tree.Set(prefix+".requires_openai_auth", true)

	out, err := tree.ToTomlString()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	if err := os.WriteFile(path, []byte(out), 0644); err != nil {
		return err
	}

	if p.CodexKey == "" {
		return nil
	}

	authPath, err := codexAuthPath()
	if err != nil {
		return err
	}
	return writeCodexAuth(authPath, p.CodexKey)
}

func readCodexProfile() (url, key, model, effort string) {
	path, err := codexConfigPath()
	if err != nil {
		return
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return
	}
	tree, err := toml.LoadBytes(data)
	if err != nil {
		return
	}
	providerName, _ := tree.Get("model_provider").(string)
	model, _ = tree.Get("model").(string)
	effort, _ = tree.Get("model_reasoning_effort").(string)
	if providerName != "" {
		url, _ = tree.Get("model_providers." + providerName + ".base_url").(string)
		key, _ = tree.Get("model_providers." + providerName + ".experimental_bearer_token").(string)
	}
	if key == "" {
		if authPath, err := codexAuthPath(); err == nil {
			key = readCodexAuthKey(authPath)
		}
	}
	return
}

func writeCodexAuth(path, key string) error {
	auth := map[string]any{}

	data, err := os.ReadFile(path)
	if err != nil && !os.IsNotExist(err) {
		return err
	}
	if len(data) > 0 {
		if err := json.Unmarshal(data, &auth); err != nil {
			return err
		}
	}

	auth["OPENAI_API_KEY"] = key

	out, err := json.MarshalIndent(auth, "", "  ")
	if err != nil {
		return err
	}
	out = append(out, '\n')

	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	return os.WriteFile(path, out, 0600)
}

func readCodexAuthKey(path string) string {
	data, err := os.ReadFile(path)
	if err != nil || len(data) == 0 {
		return ""
	}

	var auth map[string]any
	if err := json.Unmarshal(data, &auth); err != nil {
		return ""
	}

	if key, _ := auth["OPENAI_API_KEY"].(string); key != "" {
		return key
	}
	return ""
}

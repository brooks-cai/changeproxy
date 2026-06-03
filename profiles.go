// Author: caizh <brookstscai@gmail.com>

package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

type Profile struct {
	Name                 string `json:"name"`
	Type                 string `json:"type,omitempty"`
	ClaudeURL            string `json:"claude_url,omitempty"`
	ClaudeKey            string `json:"claude_key,omitempty"`
	ClaudeModel          string `json:"claude_model,omitempty"`
	CodexURL             string `json:"codex_url,omitempty"`
	CodexKey             string `json:"codex_key,omitempty"`
	CodexModel           string `json:"codex_model,omitempty"`
	CodexReasoningEffort string `json:"codex_reasoning_effort,omitempty"`
}

const (
	ProfileTypeClaude = "claude"
	ProfileTypeCodex  = "codex"
)

type CurrentState struct {
	Claude string `json:"claude"`
	Codex  string `json:"codex"`
}

type Store struct {
	Current       string             `json:"current,omitempty"`
	CurrentClaude string             `json:"current_claude,omitempty"`
	CurrentCodex  string             `json:"current_codex,omitempty"`
	Profiles      map[string]Profile `json:"profiles"`
}

func storeDir() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".changeproxy"), nil
}

func storePath() (string, error) {
	dir, err := storeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(dir, "profiles.json"), nil
}

func loadStore() (*Store, error) {
	path, err := storePath()
	if err != nil {
		return nil, err
	}
	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return &Store{Profiles: map[string]Profile{}}, nil
	}
	if err != nil {
		return nil, err
	}
	var s Store
	if err := json.Unmarshal(data, &s); err != nil {
		return nil, err
	}
	if s.Profiles == nil {
		s.Profiles = map[string]Profile{}
	}
	normalizeStore(&s)
	return &s, nil
}

func saveStore(s *Store) error {
	dir, err := storeDir()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	path, err := storePath()
	if err != nil {
		return err
	}
	data, err := json.MarshalIndent(s, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(path, data, 0600)
}

func (s *Store) save(p Profile) {
	p = normalizeProfile(p)
	s.Profiles[p.Name] = p
}

func (s *Store) delete(name string) error {
	if _, ok := s.Profiles[name]; !ok {
		return fmt.Errorf("profile '%s' not found", name)
	}
	delete(s.Profiles, name)
	if s.Current == name {
		s.Current = ""
	}
	if s.CurrentClaude == name {
		s.CurrentClaude = ""
	}
	if s.CurrentCodex == name {
		s.CurrentCodex = ""
	}
	return nil
}

func profileHasClaude(p Profile) bool {
	return p.ClaudeURL != "" || p.ClaudeKey != "" || p.ClaudeModel != ""
}

func profileHasCodex(p Profile) bool {
	return p.CodexURL != "" || p.CodexKey != "" || p.CodexModel != "" || p.CodexReasoningEffort != ""
}

func validProfileType(t string) bool {
	return t == ProfileTypeClaude || t == ProfileTypeCodex
}

func inferProfileType(p Profile) string {
	if validProfileType(p.Type) {
		return p.Type
	}
	if profileHasCodex(p) && !profileHasClaude(p) {
		return ProfileTypeCodex
	}
	return ProfileTypeClaude
}

func normalizeProfile(p Profile) Profile {
	p.Type = inferProfileType(p)
	if p.Type == ProfileTypeClaude {
		p.CodexURL = ""
		p.CodexKey = ""
		p.CodexModel = ""
		p.CodexReasoningEffort = ""
	} else {
		p.ClaudeURL = ""
		p.ClaudeKey = ""
		p.ClaudeModel = ""
	}
	return p
}

func normalizeStore(s *Store) {
	if s.Profiles == nil {
		s.Profiles = map[string]Profile{}
		return
	}

	legacyCurrent := s.Current
	normalized := make(map[string]Profile, len(s.Profiles))
	for key, p := range s.Profiles {
		if p.Name == "" {
			p.Name = key
		}

		matchesLegacyCurrent := legacyCurrent != "" && (legacyCurrent == key || legacyCurrent == p.Name)
		matchesClaudeCurrent := s.CurrentClaude != "" && (s.CurrentClaude == key || s.CurrentClaude == p.Name)
		matchesCodexCurrent := s.CurrentCodex != "" && (s.CurrentCodex == key || s.CurrentCodex == p.Name)

		if !validProfileType(p.Type) && profileHasClaude(p) && profileHasCodex(p) {
			claude := Profile{
				Name:        uniqueProfileName(normalized, p.Name+" Claude Code"),
				Type:        ProfileTypeClaude,
				ClaudeURL:   p.ClaudeURL,
				ClaudeKey:   p.ClaudeKey,
				ClaudeModel: p.ClaudeModel,
			}
			normalized[claude.Name] = claude

			codex := Profile{
				Name:                 uniqueProfileName(normalized, p.Name+" Codex"),
				Type:                 ProfileTypeCodex,
				CodexURL:             p.CodexURL,
				CodexKey:             p.CodexKey,
				CodexModel:           p.CodexModel,
				CodexReasoningEffort: p.CodexReasoningEffort,
			}
			normalized[codex.Name] = codex

			if matchesLegacyCurrent || matchesClaudeCurrent {
				s.CurrentClaude = claude.Name
			}
			if matchesLegacyCurrent || matchesCodexCurrent {
				s.CurrentCodex = codex.Name
			}
			continue
		}

		p = normalizeProfile(p)
		p.Name = uniqueProfileName(normalized, p.Name)
		normalized[p.Name] = p

		if matchesLegacyCurrent {
			setCurrentForProfile(s, p)
		}
		if matchesClaudeCurrent && p.Type == ProfileTypeClaude {
			s.CurrentClaude = p.Name
		}
		if matchesCodexCurrent && p.Type == ProfileTypeCodex {
			s.CurrentCodex = p.Name
		}
	}

	s.Profiles = normalized
	if !currentMatchesType(s.Profiles, s.CurrentClaude, ProfileTypeClaude) {
		s.CurrentClaude = ""
	}
	if !currentMatchesType(s.Profiles, s.CurrentCodex, ProfileTypeCodex) {
		s.CurrentCodex = ""
	}
	if _, ok := s.Profiles[s.Current]; !ok {
		s.Current = ""
	}
}

func setCurrentForProfile(s *Store, p Profile) {
	s.Current = p.Name
	if p.Type == ProfileTypeClaude {
		s.CurrentClaude = p.Name
	}
	if p.Type == ProfileTypeCodex {
		s.CurrentCodex = p.Name
	}
}

func currentMatchesType(profiles map[string]Profile, name, profileType string) bool {
	if name == "" {
		return true
	}
	p, ok := profiles[name]
	return ok && p.Type == profileType
}

func uniqueProfileName(profiles map[string]Profile, preferred string) string {
	if preferred == "" {
		preferred = "profile"
	}
	if _, exists := profiles[preferred]; !exists {
		return preferred
	}
	for i := 2; ; i++ {
		next := fmt.Sprintf("%s %d", preferred, i)
		if _, exists := profiles[next]; !exists {
			return next
		}
	}
}

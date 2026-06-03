// Author: caizh <brookstscai@gmail.com>

package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

type App struct {
	ctx context.Context
}

type CLIStatus struct {
	Installed bool   `json:"installed"`
	Path      string `json:"path,omitempty"`
	Version   string `json:"version,omitempty"`
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

func (a *App) ListProfiles() ([]Profile, error) {
	s, err := loadStore()
	if err != nil {
		return nil, err
	}
	list := make([]Profile, 0, len(s.Profiles))
	for _, p := range s.Profiles {
		list = append(list, p)
	}
	return list, nil
}

func (a *App) GetCurrent() (string, error) {
	s, err := loadStore()
	if err != nil {
		return "", err
	}
	return s.Current, nil
}

func (a *App) GetCurrentState() (CurrentState, error) {
	s, err := loadStore()
	if err != nil {
		return CurrentState{}, err
	}
	return CurrentState{Claude: s.CurrentClaude, Codex: s.CurrentCodex}, nil
}

func (a *App) GetProfile(name string) (Profile, error) {
	s, err := loadStore()
	if err != nil {
		return Profile{}, err
	}
	p, ok := s.Profiles[name]
	if !ok {
		return Profile{}, fmt.Errorf("profile '%s' not found", name)
	}
	return p, nil
}

func (a *App) SaveProfile(p Profile) error {
	if p.Name == "" {
		return fmt.Errorf("profile name cannot be empty")
	}
	if !validProfileType(p.Type) {
		return fmt.Errorf("profile type must be claude or codex")
	}
	s, err := loadStore()
	if err != nil {
		return err
	}
	s.save(p)
	return saveStore(s)
}

func (a *App) DeleteProfile(name string) error {
	s, err := loadStore()
	if err != nil {
		return err
	}
	if err := s.delete(name); err != nil {
		return err
	}
	return saveStore(s)
}

func (a *App) UseProfile(name string) error {
	s, err := loadStore()
	if err != nil {
		return err
	}
	p, ok := s.Profiles[name]
	if !ok {
		return fmt.Errorf("profile '%s' not found", name)
	}
	p = normalizeProfile(p)
	switch p.Type {
	case ProfileTypeClaude:
		if !profileHasClaude(p) {
			return fmt.Errorf("claude profile is empty")
		}
		if err := applyClaudeProfile(p); err != nil {
			return fmt.Errorf("claude: %w", err)
		}
	case ProfileTypeCodex:
		if !profileHasCodex(p) {
			return fmt.Errorf("codex profile is empty")
		}
		if err := applyCodexProfile(p); err != nil {
			return fmt.Errorf("codex: %w", err)
		}
	default:
		return fmt.Errorf("unknown profile type: %s", p.Type)
	}
	setCurrentForProfile(s, p)
	return saveStore(s)
}

func (a *App) UseClaudeOnly(name string) error {
	s, err := loadStore()
	if err != nil {
		return err
	}
	p, ok := s.Profiles[name]
	if !ok {
		return fmt.Errorf("profile '%s' not found", name)
	}
	p = normalizeProfile(p)
	if p.Type != ProfileTypeClaude {
		return fmt.Errorf("profile '%s' is not a Claude Code profile", name)
	}
	if !profileHasClaude(p) {
		return fmt.Errorf("claude profile is empty")
	}
	if err := applyClaudeProfile(p); err != nil {
		return err
	}
	setCurrentForProfile(s, p)
	return saveStore(s)
}

func (a *App) UseCodexOnly(name string) error {
	s, err := loadStore()
	if err != nil {
		return err
	}
	p, ok := s.Profiles[name]
	if !ok {
		return fmt.Errorf("profile '%s' not found", name)
	}
	p = normalizeProfile(p)
	if p.Type != ProfileTypeCodex {
		return fmt.Errorf("profile '%s' is not a Codex profile", name)
	}
	if !profileHasCodex(p) {
		return fmt.Errorf("codex profile is empty")
	}
	if err := applyCodexProfile(p); err != nil {
		return err
	}
	setCurrentForProfile(s, p)
	return saveStore(s)
}

func (a *App) CheckCodexCLI() (CLIStatus, error) {
	if status, ok := checkCodexCommand(); ok {
		return status, nil
	}

	if path := findCodexDesktopApp(); path != "" {
		return CLIStatus{Installed: true, Path: path}, nil
	}

	return CLIStatus{Installed: false}, nil
}

func checkCodexCommand() (CLIStatus, bool) {
	if runtime.GOOS == "linux" {
		return checkCodexCommandWithType()
	}

	path, err := exec.LookPath("codex")
	if err != nil {
		return CLIStatus{}, false
	}

	status := CLIStatus{Installed: true, Path: path}
	if version := codexCommandVersion(path, false); version != "" {
		status.Version = version
	}
	return status, true
}

func checkCodexCommandWithType() (CLIStatus, bool) {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	out, err := linuxShellCommand(ctx, "type codex").CombinedOutput()
	if err != nil {
		return CLIStatus{}, false
	}

	status := CLIStatus{
		Installed: true,
		Path:      parseCodexTypeOutput(strings.TrimSpace(string(out))),
	}
	if status.Path == "" {
		status.Path = strings.TrimSpace(string(out))
	}
	if version := codexCommandVersion("codex", true); version != "" {
		status.Version = version
	}
	return status, true
}

func linuxShellCommand(ctx context.Context, command string) *exec.Cmd {
	if bash, err := exec.LookPath("bash"); err == nil {
		return exec.CommandContext(ctx, bash, "-lc", command)
	}
	return exec.CommandContext(ctx, "sh", "-c", command)
}

func parseCodexTypeOutput(output string) string {
	for _, line := range strings.Split(output, "\n") {
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}
		if strings.HasPrefix(line, "codex is ") {
			value := strings.TrimSpace(strings.TrimPrefix(line, "codex is "))
			if path := absolutePathFromTypeValue(value); path != "" {
				return path
			}
		}
		if filepath.IsAbs(line) {
			return line
		}
	}
	return ""
}

func absolutePathFromTypeValue(value string) string {
	if filepath.IsAbs(value) {
		return value
	}

	if open := strings.Index(value, "("); open >= 0 {
		if close := strings.Index(value[open+1:], ")"); close >= 0 {
			candidate := strings.TrimSpace(value[open+1 : open+1+close])
			if filepath.IsAbs(candidate) {
				return candidate
			}
		}
	}

	return ""
}

func codexCommandVersion(command string, throughShell bool) string {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	var cmd *exec.Cmd
	if throughShell {
		cmd = linuxShellCommand(ctx, "codex --version")
	} else {
		cmd = exec.CommandContext(ctx, command, "--version")
	}

	out, err := cmd.CombinedOutput()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

func findCodexDesktopApp() string {
	for _, path := range codexDesktopCandidates() {
		if _, err := os.Stat(path); err == nil {
			return path
		}
	}
	for _, pattern := range codexDesktopGlobCandidates() {
		matches, err := filepath.Glob(pattern)
		if err != nil {
			continue
		}
		for _, path := range matches {
			if _, err := os.Stat(path); err == nil {
				return path
			}
		}
	}
	return ""
}

func codexDesktopCandidates() []string {
	var candidates []string
	add := func(parts ...string) {
		if len(parts) == 0 || parts[0] == "" {
			return
		}
		candidates = append(candidates, filepath.Join(parts...))
	}
	addExe := func(dir string) {
		if dir == "" {
			return
		}
		add(dir, "Codex.exe")
		add(dir, "OpenAI Codex.exe")
	}
	addWindowsShortcut := func(base string) {
		if base == "" {
			return
		}
		add(base, "Microsoft", "Windows", "Start Menu", "Programs", "Codex.lnk")
		add(base, "Microsoft", "Windows", "Start Menu", "Programs", "OpenAI Codex.lnk")
		add(base, "Microsoft", "Windows", "Start Menu", "Programs", "Codex", "Codex.lnk")
		add(base, "Microsoft", "Windows", "Start Menu", "Programs", "OpenAI Codex", "OpenAI Codex.lnk")
	}

	switch runtime.GOOS {
	case "windows":
		localAppData := os.Getenv("LOCALAPPDATA")
		if localAppData != "" {
			addExe(filepath.Join(localAppData, "Programs", "Codex"))
			addExe(filepath.Join(localAppData, "Programs", "OpenAI Codex"))
			addExe(filepath.Join(localAppData, "Codex"))
			addExe(filepath.Join(localAppData, "OpenAI Codex"))
			add(localAppData, "Codex", "Update.exe")
			add(localAppData, "OpenAI Codex", "Update.exe")
			add(localAppData, "Microsoft", "WindowsApps", "Codex.exe")
		}

		for _, base := range []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)")} {
			if base == "" {
				continue
			}
			addExe(filepath.Join(base, "Codex"))
			addExe(filepath.Join(base, "OpenAI Codex"))
			addExe(filepath.Join(base, "OpenAI", "Codex"))
		}

		addWindowsShortcut(os.Getenv("APPDATA"))
		addWindowsShortcut(os.Getenv("PROGRAMDATA"))

	case "darwin":
		candidates = append(candidates,
			"/Applications/Codex.app",
			"/Applications/OpenAI Codex.app",
		)
		if home, err := os.UserHomeDir(); err == nil {
			add(home, "Applications", "Codex.app")
			add(home, "Applications", "OpenAI Codex.app")
		}

	default:
		if home, err := os.UserHomeDir(); err == nil {
			add(home, ".local", "share", "applications", "codex.desktop")
			add(home, ".local", "share", "applications", "openai-codex.desktop")
		}
		candidates = append(candidates,
			"/usr/share/applications/codex.desktop",
			"/usr/share/applications/openai-codex.desktop",
			"/opt/Codex/codex",
			"/opt/codex/codex",
		)
	}

	return uniqueNonEmpty(candidates)
}

func codexDesktopGlobCandidates() []string {
	if runtime.GOOS != "windows" {
		return nil
	}

	localAppData := os.Getenv("LOCALAPPDATA")
	if localAppData == "" {
		return nil
	}

	return uniqueNonEmpty([]string{
		filepath.Join(localAppData, "Codex", "app-*", "Codex.exe"),
		filepath.Join(localAppData, "OpenAI Codex", "app-*", "Codex.exe"),
		filepath.Join(localAppData, "OpenAI Codex", "app-*", "OpenAI Codex.exe"),
	})
}

func uniqueNonEmpty(paths []string) []string {
	seen := make(map[string]struct{}, len(paths))
	out := make([]string, 0, len(paths))
	for _, path := range paths {
		if path == "" {
			continue
		}
		key := strings.ToLower(path)
		if _, ok := seen[key]; ok {
			continue
		}
		seen[key] = struct{}{}
		out = append(out, path)
	}
	return out
}

// RestartExtensionHost 重启 VSCode 扩展宿主，使 Codex 插件读取新配置
func (a *App) RestartExtensionHost() error {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("cmd", "/C", "code", "--command", "workbench.action.restartExtensionHost")
	default:
		cmd = exec.Command("code", "--command", "workbench.action.restartExtensionHost")
	}
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("无法执行 VSCode 命令，请确认 code 已加入 PATH：%w", err)
	}
	return nil
}

func (a *App) ImportFromConfig() (Profile, error) {
	claudeURL, claudeKey, claudeModel := readClaudeProfile()
	codexURL, codexKey, codexModel, codexEffort := readCodexProfile()
	p := Profile{
		Name: "imported",
	}
	if codexURL != "" || codexKey != "" || codexModel != "" || codexEffort != "" {
		p.Name = "imported-codex"
		p.Type = ProfileTypeCodex
		p.CodexURL = codexURL
		p.CodexKey = codexKey
		p.CodexModel = codexModel
		p.CodexReasoningEffort = codexEffort
		return p, nil
	}
	p.Name = "imported-claude"
	p.Type = ProfileTypeClaude
	p.ClaudeURL = claudeURL
	p.ClaudeKey = claudeKey
	p.ClaudeModel = claudeModel
	return p, nil
}

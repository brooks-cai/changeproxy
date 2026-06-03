export namespace main {
	
	export class CLIStatus {
	    installed: boolean;
	    path?: string;
	    version?: string;
	
	    static createFrom(source: any = {}) {
	        return new CLIStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.installed = source["installed"];
	        this.path = source["path"];
	        this.version = source["version"];
	    }
	}
	export class CurrentState {
	    claude: string;
	    codex: string;
	
	    static createFrom(source: any = {}) {
	        return new CurrentState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.claude = source["claude"];
	        this.codex = source["codex"];
	    }
	}
	export class Profile {
	    name: string;
	    type?: string;
	    claude_url?: string;
	    claude_key?: string;
	    claude_model?: string;
	    codex_url?: string;
	    codex_key?: string;
	    codex_model?: string;
	    codex_reasoning_effort?: string;
	
	    static createFrom(source: any = {}) {
	        return new Profile(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.type = source["type"];
	        this.claude_url = source["claude_url"];
	        this.claude_key = source["claude_key"];
	        this.claude_model = source["claude_model"];
	        this.codex_url = source["codex_url"];
	        this.codex_key = source["codex_key"];
	        this.codex_model = source["codex_model"];
	        this.codex_reasoning_effort = source["codex_reasoning_effort"];
	    }
	}

}


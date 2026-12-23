from dataclasses import dataclass


@dataclass
class Tool:
    name: str
    description: str
    args_schema: str
    fn: callable

    def run(self, args: dict):
        return self.fn(**args)

# Authoring helper for the MiniMind and LearnHarness courses. Each authoring file in gen/deep/ calls lesson() and exposes D (deep text), G (diagrams) and LESSONS.
def make(store):
    D, G, LESSONS = store['D'], store['G'], store['LESSONS']
    def lesson(step, title, body, deep, diag, ex):
        LESSONS.append(dict(step=step, engine='py', title=title, body=body.strip('\n'), ex=[dict(id=f'{step}#{i+1}', **e) for i, e in enumerate(ex)]))
        D[step] = deep.strip('\n')
        if diag: G[step] = diag
    return lesson

import IssueLayout from '../../Components/IssueLayout'

export default function PersistentLayoutFirst() {
    return <p data-testid="page-name">First page</p>
}

PersistentLayoutFirst.layout = (page) => <IssueLayout>{page}</IssueLayout>
